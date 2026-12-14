import { Button, LocalAlert, Skeleton } from '@navikt/ds-react';
import classNames from 'classnames';
import { isAfter, parseISO } from 'date-fns';
import React, { Suspense, useState } from 'react';
import { shallowEqual, useSelector } from 'react-redux';
import { Await, useRouteLoaderData } from 'react-router';

import { Lest } from '../../datatypes/lestTypes';
import { Mal, Me } from '../../datatypes/oppfolgingTypes';
import NotifikasjonMarkering from '../../felles-komponenter/utils/NotifikasjonMarkering';
import { selectIdentitetData } from '../identitet/identitet-selector';
import { selectLestAktivitetsplan } from '../lest/lest-selector';
import { selectGjeldendeMal, selectMalStatus } from '../mal/aktivitetsmal-selector';
import { InitialPageLoadResult } from '../../routing/loaders';
import MalContent, { MalRedigerKnapp } from './MalContent';
import { ReadWriteMode, selectReadWriteMode } from '../../utils/readOrWriteModeSlice';
import { ChevronDownIcon, ChevronUpIcon, CompassIcon } from '@navikt/aksel-icons';
import useSidetittel from '../../felles-komponenter/hooks/useSidetittel';

function MittMaal() {
    const avhengigheter = useSelector(selectMalStatus, shallowEqual);
    const malData = useSelector(selectGjeldendeMal, shallowEqual);
    const mal: string | undefined = malData && malData.mal;
    const readOnly = useSelector(selectReadWriteMode, shallowEqual) == ReadWriteMode.READ;

    useSidetittel("Mitt mål")

    const disabled = readOnly;
    const nyEndring =
        erNyEndringIMal(
            malData,
            useSelector(selectLestAktivitetsplan) as any,
            useSelector(selectIdentitetData) as any,
        ) && readOnly;

    const noeHarFeilet = avhengigheter === 'ERROR';
    const { mal: malPromise } = useRouteLoaderData('root') as InitialPageLoadResult;
    const [erUtvidet, setErUtvidet] = useState(false);
    const [kanUtvides, setKanUtvides] = useState(false);
    if (noeHarFeilet) return <LocalAlert status={'error'}>Kunne ikke hente mål</LocalAlert>;
    return (
        <div
            className={classNames(
                'flex w-full flex-row items-start gap-2 rounded-lg border-2 bg-ax-bg-default px-4 py-3',
                {
                    'cursor-pointer': kanUtvides,
                    'border-dashed border-ax-border-neutral-subtle': !mal && !disabled,
                    'border-solid border-ax-border-neutral-subtle': mal || disabled,
                },
            )}
            onClick={() => kanUtvides && setErUtvidet((utvidet) => !utvidet)}
        >
            <div className="flex shrink-0 items-center gap-1 pt-1.5">
                <NotifikasjonMarkering visible={nyEndring} label="Mitt mål er endret" />
                <CompassIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
            </div>

            <div
                className={classNames('-mx-1 -mb-1 min-w-0 flex-1 rounded-sm px-1 py-1 transition-colors', {
                    'hover:bg-ax-bg-neutral-soft': kanUtvides,
                })}
            >
                <Suspense fallback={<MalFallback />}>
                    <Await resolve={malPromise}>
                        <MalContent
                            disabled={disabled}
                            mal={mal}
                            erUtvidet={erUtvidet}
                            onKanUtvidesChange={setKanUtvides}
                        />
                    </Await>
                </Suspense>
            </div>

            <div className="flex shrink-0 items-center">
                <MalRedigerKnapp mal={mal} disabled={disabled} />
                {kanUtvides && (
                    <Button
                        type="button"
                        variant="tertiary-neutral"
                        size="small"
                        aria-expanded={erUtvidet}
                        aria-controls="mitt-mal-tekst"
                        aria-label={erUtvidet ? 'Skjul hele målet' : 'Vis hele målet'}
                        icon={erUtvidet ? <ChevronUpIcon aria-hidden /> : <ChevronDownIcon aria-hidden />}
                        onClick={(event) => {
                            event.stopPropagation();
                            setErUtvidet((utvidet) => !utvidet);
                        }}
                    />
                )}
            </div>
        </div>
    );
}

const MalFallback = () => (
    <div className="flex w-full flex-1 items-center">
        <Skeleton variant="text" width="12rem" />
    </div>
);

function erNyEndringIMal(maal: Mal, aktivitetsplanLestInfo: Lest, me: Me): boolean {
    if (!maal?.mal || !maal.dato) {
        return false;
    }

    const aldriLestAktivitetsplanen = !aktivitetsplanLestInfo;

    const sisteEndringVarFraMeg =
        (maal.endretAv === 'BRUKER' && me.erBruker) || (maal.endretAv === 'VEILEDER' && me.erVeileder);

    if (aldriLestAktivitetsplanen) {
        return !sisteEndringVarFraMeg;
    }

    const maalLagdEtterSistLestAktivitetsplan = isAfter(
        parseISO(maal.dato),
        parseISO(aktivitetsplanLestInfo.tidspunkt),
    );

    return !sisteEndringVarFraMeg && !maal.lest && maalLagdEtterSistLestAktivitetsplan;
}

export default MittMaal;
