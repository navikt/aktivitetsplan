import React from 'react';

import { AktivitetStatus } from '../../../datatypes/aktivitetTypes';
import DragbartAktivitetskort from '../../../moduler/aktivitet/aktivitet-kort/DragbartAktivitetskort';
import type { TavleAktivitet } from '../Aktivitetskolonner';
import DropTargetKolonne from './DropTargetKolonne';
import KolonneHeader, { kolonneOverskriftId } from './KolonneHeader';

interface Props {
    status: Exclude<AktivitetStatus, AktivitetStatus.FULLFOERT | AktivitetStatus.AVBRUTT>;
    aktiviteter: TavleAktivitet[];
}

const Kolonne = ({ status, aktiviteter }: Props) => {
    const aktivitetsListe = aktiviteter.map((aktivitet, index) => (
        <li key={aktivitet.id}>
            <DragbartAktivitetskort aktivitet={aktivitet} group={status} index={index} />
        </li>
    ));

    return (
        <DropTargetKolonne status={status}>
            <KolonneHeader status={status} />
            {aktivitetsListe.length > 0 && (
                <ul className="list-none p-0 m-0" aria-labelledby={kolonneOverskriftId(status)}>
                    {aktivitetsListe}
                </ul>
            )}
        </DropTargetKolonne>
    );
};

export default Kolonne;
