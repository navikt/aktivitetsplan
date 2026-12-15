import React from 'react';

import { AktivitetStatus, AlleAktiviteter } from '../../../datatypes/aktivitetTypes';
import loggEvent from '../../../felles-komponenter/utils/logging';
import DragbartAktivitetskort from '../../../moduler/aktivitet/aktivitet-kort/DragbartAktivitetskort';
import { useErVeileder } from '../../../Provider';
import InvertedLestMer from './InvertedLesMer';

const LOGGING_VISELDREAKITIVITETER = 'aktivitetsplan.viseldreaktiviter';
const LOGGING_SKJULELDREAKTIVITETER = 'aktivitetsplan.skjuleldreaktiviter';

interface Props {
    aktiviteteterTilDatoMerEnnToManederSiden: AlleAktiviteter[];
    aktivitetTekst: string;
    status: AktivitetStatus;
    startIndex: number;
}

const SkjulEldreAktiviteterFraKolonne = (props: Props) => {
    const erVeileder = useErVeileder();
    const aktiviteter = props.aktiviteteterTilDatoMerEnnToManederSiden;
    const hidden = aktiviteter.length === 0;
    const { aktivitetTekst } = props;

    const liste = aktiviteter.map((aktivitet, index) => (
        <li key={aktivitet.id}>
            <DragbartAktivitetskort
                aktivitet={aktivitet}
                group={props.status}
                index={props.startIndex + index} />
        </li>
    ));

    return (
        <InvertedLestMer
            hidden={hidden}
            onOpen={() => loggEvent(LOGGING_VISELDREAKITIVITETER, { erVeileder })}
            onClose={() => loggEvent(LOGGING_SKJULELDREAKTIVITETER, { erVeileder })}
            apneTekst={`Vis ${aktivitetTekst}`}
            lukkTekst={`Skjul ${aktivitetTekst}`}
        >
            <ul className="list-none p-0 m-0" aria-label={props.aktivitetTekst}>
                {liste}
            </ul>
        </InvertedLestMer>
    );
};

export default SkjulEldreAktiviteterFraKolonne;
