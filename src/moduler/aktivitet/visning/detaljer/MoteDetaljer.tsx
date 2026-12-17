import { Table } from '@navikt/ds-react';
import React from 'react';

import { MOTE_TYPE } from '../../../../constant';
import { AlleAktiviteter } from '../../../../datatypes/aktivitetTypes';
import { Motedeltaker, MotedeltakerRolle, motedeltakerRolleTekst } from '../../../../datatypes/internAktivitetTypes';
import { useErVeileder } from '../../../../Provider';
import { formaterDatoManed, norskTidSuffix } from '../../../../utils/dateUtils';
import { kanalMap } from '../../../../utils/textMappers';
import { beregnKlokkeslettVarighet, formatterKlokkeslett, formatterVarighet } from '../../aktivitet-util';
import Informasjonsfelt from '../hjelpekomponenter/Informasjonsfelt';

interface Props {
    aktivitet: AlleAktiviteter;
}

const deltakerPrioritet = ({ roller }: Motedeltaker) => {
    if (roller.includes(MotedeltakerRolle.BRUKER)) return 0;
    return roller.includes(MotedeltakerRolle.VEILEDER) ? 1 : 2;
};

const MoteDetaljer = ({ aktivitet }: Props) => {
    const erVeileder = useErVeileder();
    if (aktivitet.type !== MOTE_TYPE) {
        return null;
    }

    const moteTid = beregnKlokkeslettVarighet(aktivitet);
    const motedeltakere = (aktivitet.motedeltakere ?? []).toSorted(
        (a, b) => deltakerPrioritet(a) - deltakerPrioritet(b),
    );

    return (
        <>
            <Informasjonsfelt key="dato" tittel="Dato" innhold={formaterDatoManed(aktivitet.fraDato)} />
            <Informasjonsfelt
                key="klokkeslett"
                tittel={`Klokkeslett${norskTidSuffix(aktivitet.fraDato)}`}
                innhold={formatterKlokkeslett(moteTid?.klokkeslett)}
            />
            <Informasjonsfelt key="kanal" tittel="Møteform" innhold={aktivitet.kanal && kanalMap[aktivitet.kanal]} />
            <Informasjonsfelt key="varighet" tittel="Varighet" innhold={formatterVarighet(moteTid?.varighet)} />
            {motedeltakere.length > 0 && (
                <Informasjonsfelt
                    tittel="Deltakere"
                    fullbredde
                    innhold={
                        <Table size="medium" zebraStripes aria-label="Deltakere" className="table-fixed">
                            <Table.Header>
                                <Table.Row>
                                    <Table.HeaderCell scope="col" className="w-1/2">
                                        Navn
                                    </Table.HeaderCell>
                                    <Table.HeaderCell scope="col">Roller</Table.HeaderCell>
                                </Table.Row>
                            </Table.Header>
                            <Table.Body className="[&>tr>td]:py-[var(--ax-space-8)]">
                                {motedeltakere.map((deltaker) => {
                                    const skjulNavn = !erVeileder && deltaker.roller.includes(MotedeltakerRolle.TOLK);
                                    const roller = deltaker.roller
                                        .filter((rolle) => erVeileder || rolle !== MotedeltakerRolle.BRUKER)
                                        .map((rolle) => motedeltakerRolleTekst[rolle])
                                        .join(', ');
                                    return (
                                        <Table.Row key={`${deltaker.navn + deltaker.roller}`}>
                                            <Table.DataCell className="wrap-anywhere">
                                                {skjulNavn ? '—' : deltaker.navn.trim()}
                                            </Table.DataCell>
                                            <Table.DataCell className="wrap-anywhere">{roller}</Table.DataCell>
                                        </Table.Row>
                                    );
                                })}
                            </Table.Body>
                        </Table>
                    }
                />
            )}
            <Informasjonsfelt
                key="adresse"
                tittel="Møtested eller annen praktisk informasjon"
                innhold={aktivitet.adresse}
                formattertTekst
                fullbredde
            />
            <Informasjonsfelt
                key="bakgrunn"
                tittel="Hensikt med møtet"
                innhold={aktivitet.beskrivelse}
                formattertTekst
                fullbredde
            />
            <Informasjonsfelt
                key="forberedelser"
                tittel="Forberedelser til møtet"
                innhold={aktivitet.forberedelser}
                formattertTekst
                fullbredde
            />
        </>
    );
};

export default MoteDetaljer;
