import { useErVeileder } from '../../Provider';
import { useNavigate } from 'react-router';
import { useRoutes } from '../../routing/useRoutes';
import { loggMittMalKlikk } from '../../felles-komponenter/utils/logging';
import { logKlikkKnapp } from '../../analytics/analytics';
import { shallowEqual, useSelector } from 'react-redux';
import { Button, Heading } from '@navikt/ds-react';
import { PencilIcon } from '@navikt/aksel-icons';
import React from 'react';
import { selectViserAktivPeriode } from '../oppfolging-status/oppfolging-selector';
import MalText from './MalTekst';

interface MalContentProps {
    mal?: string;
    disabled: boolean;
}

function MalContent(props: MalContentProps) {
    const { disabled, mal } = props;
    const erVeileder = useErVeileder();
    const navigate = useNavigate();
    const { malRoute } = useRoutes();
    const endreMal = (tekst: string) => {
        navigate(malRoute());
        loggMittMalKlikk(erVeileder);
        logKlikkKnapp(tekst);
    };

    const viserInnevaerendePeriode = useSelector(selectViserAktivPeriode, shallowEqual);

    if (!mal && !disabled) {
        return (
            <div className="flex w-full min-w-0 flex-row items-center gap-1">
                <div className="min-w-0 flex-1 line-clamp-2">
                    <Heading level="2" size="small" className="inline">
                        Mitt mål:{' '}
                    </Heading>
                    <MalText disabled={disabled} mal={mal} className="inline" />
                </div>
                <Button
                    onClick={() => endreMal('Sett et mål')}
                    variant="tertiary"
                    size="small"
                    icon={<PencilIcon aria-hidden />}
                    className="hidden shrink-0 sm:flex"
                >
                    <span className="hidden sm:inline">Sett et mål</span>
                </Button>
            </div>
        );
    }

    const knappTekst = viserInnevaerendePeriode ? 'Rediger' : 'Se tidligere mål';

    return (
        <div className="flex w-full min-w-0 flex-row items-center gap-1">
            <div className="min-w-0 flex-1 line-clamp-2">
                <Heading level="2" size="small" className="inline">
                    Mitt mål:{' '}
                </Heading>
                <MalText disabled={disabled} mal={mal} className="inline" />
            </div>
            <Button
                onClick={() => endreMal(knappTekst)}
                variant="tertiary"
                size="small"
                icon={<PencilIcon aria-hidden />}
                className="hidden shrink-0 sm:flex"
            >
                <span className="hidden sm:inline">{knappTekst}</span>
            </Button>
        </div>
    );
}

interface MalRedigerKnappProps {
    mal?: string;
    disabled: boolean;
    className?: string;
}

export function MalRedigerKnapp({ mal, disabled, className }: MalRedigerKnappProps) {
    const erVeileder = useErVeileder();
    const navigate = useNavigate();
    const { malRoute } = useRoutes();
    const viserInnevaerendePeriode = useSelector(selectViserAktivPeriode, shallowEqual);

    const endreMal = (tekst: string) => {
        navigate(malRoute());
        loggMittMalKlikk(erVeileder);
        logKlikkKnapp(tekst);
    };

    if (!mal && !disabled) {
        return (
            <Button
                onClick={() => endreMal('Sett et mål')}
                variant="tertiary"
                size="small"
                icon={<PencilIcon aria-hidden />}
                className={className}
            >
                <span className="hidden sm:inline">Sett et mål</span>
            </Button>
        );
    }

    const knappTekst = viserInnevaerendePeriode ? 'Rediger' : 'Se tidligere mål';

    return (
        <Button
            onClick={() => endreMal(knappTekst)}
            variant="tertiary"
            size="small"
            icon={<PencilIcon aria-hidden />}
            className={`shrink-0 ${className ?? ''}`}
        >
            <span className="hidden sm:inline">{knappTekst}</span>
        </Button>
    );
}

export default MalContent;
