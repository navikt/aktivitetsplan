import React from 'react';

import { AktivitetStatus, AlleAktiviteter } from '../../../datatypes/aktivitetTypes';
import DragbartAktivitetskort from '../../../moduler/aktivitet/aktivitet-kort/DragbartAktivitetskort';
import { splitIEldreOgNyereAktiviteter } from '../../../moduler/aktivitet/aktivitet-util';
import type { TavleAktivitet } from '../Aktivitetskolonner';
import DropTargetKolonne from './DropTargetKolonne';
import KolonneHeader, { kolonneOverskriftId } from './KolonneHeader';
import SkjulEldreAktiviteterFraKolonne from './SkjulEldreAktiviteterFraKolonne';

interface Props {
    status: AktivitetStatus.FULLFOERT | AktivitetStatus.AVBRUTT;
    aktiviteter: TavleAktivitet[];
}

const KolonneSomSkjulerEldreAktiviteter = ({ status, aktiviteter }: Props) => {
    const previewAktiviteter = aktiviteter.filter((aktivitet) => aktivitet.status !== status);
    const { nyereAktiviteter, eldreAktiviteter } = splitIEldreOgNyereAktiviteter(
        aktiviteter.filter((aktivitet) => aktivitet.status === status),
    );
    const synligeAktiviteter = [...previewAktiviteter, ...nyereAktiviteter];

    const aktivitetsListe = synligeAktiviteter.map((aktivitet: AlleAktiviteter, index) => (
        <li key={aktivitet.id}>
            <DragbartAktivitetskort aktivitet={aktivitet} group={status} index={index} />
        </li>
    ));

    const aktivitetTekst =
        status === AktivitetStatus.FULLFOERT ? 'eldre fullførte aktiviteter' : 'eldre avbrutte aktiviteter';

    return (
        <DropTargetKolonne status={status}>
            <KolonneHeader status={status} />
            <div>
                {aktivitetsListe.length > 0 && (
                    <ul className="list-none p-0 m-0" aria-labelledby={kolonneOverskriftId(status)}>
                        {aktivitetsListe}
                    </ul>
                )}
                <SkjulEldreAktiviteterFraKolonne
                    aktivitetTekst={aktivitetTekst}
                    aktiviteteterTilDatoMerEnnToManederSiden={eldreAktiviteter}
                    status={status}
                    startIndex={synligeAktiviteter.length}
                />
            </div>
        </DropTargetKolonne>
    );
};

export default KolonneSomSkjulerEldreAktiviteter;
