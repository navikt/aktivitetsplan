import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowCirclepathIcon, EnvelopeOpenIcon, PrinterSmallIcon } from '@navikt/aksel-icons';
import { Button, Checkbox, Heading } from '@navikt/ds-react';
import React, { useEffect } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Link as ReactRouterLink } from 'react-router';
import { z } from 'zod';
import loggEvent, { TRYK_PRINT } from '../../felles-komponenter/utils/logging';
import Filter from '../filtrering/Filter';
import VisValgtFilter from '../filtrering/VisValgtFilter';
import { logKlikkKnapp, logValgtFilter } from '../../analytics/analytics';
import { useSelector } from 'react-redux';
import { selectSendTilBrukerStatus } from '../verktoylinje/arkivering/arkiv-slice';
import { Status } from '../../store/createGenericSlice';
import DateRangePicker from '../../felles-komponenter/skjema/datovelger/DateRangePicker';
import { selectValgtPeriode } from '../oppfolging-status/oppfolging-selector';
import { DatoPeriode } from '../journalforing/journalforingFilter';
import { toLocalISODateString } from '../../utils/dateUtils';
import useSidetittel from '../../felles-komponenter/hooks/useSidetittel';

const schema = z.object({
    inkluderDialoger: z.boolean(),
    fraDato: z.date().optional(),
    tilDato: z.date().optional(),
});

export type PrintVerktoylinjeFormValues = z.infer<typeof schema>;

interface Props {
    tilbakeRoute?: string;
    kanSkriveUt: boolean;
    oppdaterForhaandsvistPdf: () => void;
    skrivUt: () => void;
    sendTilBruker: () => void;
    kanSendeTilBruker: boolean;
    pdfMåOppdateresEtterFilterendring: boolean;
    inkluderDialoger: boolean;
    setInkluderDialoger: (inkluderDialoger: boolean) => void;
    setValgtDatoRange: (datoPeriode: DatoPeriode | undefined) => void;
}

function PrintVerktoylinje({
    tilbakeRoute,
    kanSkriveUt,
    oppdaterForhaandsvistPdf,
    skrivUt,
    kanSendeTilBruker,
    sendTilBruker,
    pdfMåOppdateresEtterFilterendring,
    inkluderDialoger,
    setInkluderDialoger,
    setValgtDatoRange,
}: Props) {
    const sendTilBrukerStatus = useSelector(selectSendTilBrukerStatus);
    const valgtOppfolgingsperiode = useSelector(selectValgtPeriode);
    const senderTilBruker = [Status.PENDING, Status.RELOADING].includes(sendTilBrukerStatus);

    const defaultValues = {
        inkluderDialoger: inkluderDialoger,
        fraDato: valgtOppfolgingsperiode?.start ? new Date(valgtOppfolgingsperiode.start) : undefined,
        tilDato: valgtOppfolgingsperiode?.slutt ? new Date(valgtOppfolgingsperiode.slutt) : undefined,
    };

    const formHandlers = useForm<PrintVerktoylinjeFormValues>({
        defaultValues: defaultValues,
        resolver: zodResolver(schema),
    });

    const { register, watch } = formHandlers;

    const inkluderDialogerValue = watch('inkluderDialoger');
    const fraDatoValue = watch('fraDato');
    const tilDatoValue = watch('tilDato');

    useSidetittel("Skriv ut")

    useEffect(() => {
        setInkluderDialoger(inkluderDialogerValue);
    }, [inkluderDialogerValue]);

    useEffect(() => {
        if (fraDatoValue && tilDatoValue && fraDatoValue instanceof Date && tilDatoValue instanceof Date) {
            setValgtDatoRange({ fra: toLocalISODateString(fraDatoValue), til: toLocalISODateString(tilDatoValue) });
        }
    }, [fraDatoValue, tilDatoValue]);

    const logValgteFiltre = () => {
        logValgtFilter(inkluderDialogerValue ? 'Inkluder dialoger' : 'Ekskluder dialoger');
        logValgtFilter(fraDatoValue && tilDatoValue ? 'Filtrert på dato' : 'Ingen datofilter');
    };

    const nullstillValgtDatoRange = () => {
        setValgtDatoRange(undefined);
    };

    return (
        <>
            <Heading className="print:hidden" spacing size={'large'}>
                Skriv ut aktivitetsplanen
            </Heading>
            <div className="print:hidden self-start flex flex-row mb-8 items-center gap-x-10">
                {tilbakeRoute ? (
                    <ReactRouterLink
                        className="text-ax-text-accent-subtle underline hover:no-underline"
                        to={tilbakeRoute}
                        tabIndex={0}
                    >
                        Tilbake
                    </ReactRouterLink>
                ) : null}
                <div className="self-start flex flex-row gap-4 items-center">
                    <Filter />
                    <Button icon={<ArrowCirclepathIcon aria-hidden />} onClick={oppdaterForhaandsvistPdf}>
                        Oppdater visning
                    </Button>
                </div>
                <div className="self-start flex flex-row items-center gap-4">
                    {kanSkriveUt ? (
                        <Button
                            icon={<PrinterSmallIcon aria-hidden />}
                            onClick={() => {
                                skrivUt();
                                loggEvent(TRYK_PRINT);
                                logKlikkKnapp('Skriv ut');
                                logValgteFiltre();
                            }}
                            disabled={pdfMåOppdateresEtterFilterendring}
                        >
                            Skriv ut
                        </Button>
                    ) : null}
                    {kanSendeTilBruker && (
                        <Button
                            icon={<EnvelopeOpenIcon aria-hidden />}
                            onClick={() => {
                                sendTilBruker();
                                logKlikkKnapp('Journalfør og send til bruker');
                                logValgteFiltre();
                            }}
                            loading={senderTilBruker}
                            disabled={pdfMåOppdateresEtterFilterendring}
                        >
                            Journalfør og send til bruker
                        </Button>
                    )}
                </div>
            </div>
            <FormProvider {...formHandlers}>
                <div className="flex gap-y-4 flex-col">
                    <Checkbox {...register('inkluderDialoger')}>Inkluder dialoger</Checkbox>
                    <div className="flex items-end gap-4">
                        <DateRangePicker
                            from={{
                                name: 'fraDato',
                                required: false,
                                minDate: defaultValues?.fraDato,
                            }}
                            to={{
                                name: 'tilDato',
                                required: false,
                                maxDate: defaultValues?.tilDato,
                            }}
                            onReset={nullstillValgtDatoRange}
                        />
                    </div>
                </div>
            </FormProvider>
            <div className="print:hidden mt-4 mb-8">
                <VisValgtFilter />
            </div>
        </>
    );
}

export default PrintVerktoylinje;
