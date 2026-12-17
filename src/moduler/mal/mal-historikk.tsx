import { Accordion, Heading } from '@navikt/ds-react';
import React from 'react';
import { shallowEqual, useSelector } from 'react-redux';

import { Mal } from '../../datatypes/oppfolgingTypes';
import { useErVeileder } from '../../Provider';
import { formaterDatoEllerTidSiden } from '../../utils/dateUtils';
import CustomBodyLong from '../aktivitet/visning/hjelpekomponenter/CustomBodyLong';
import { selectMalListe } from './malliste-selector';

const identitetMap = (erVeileder: boolean, endretAv: string) => {
    if (erVeileder) {
        return endretAv === 'BRUKER' ? 'bruker' : 'Nav';
    }
    return endretAv === 'BRUKER' ? 'deg' : 'Nav';
};

function malListeVisning(gjeldendeMal: Mal, erVeileder: boolean) {
    return (
        <article key={gjeldendeMal.dato} className="pb-4 last:pb-0">
            <span className="font-ax-bold">
                {gjeldendeMal.mal ? 'Skrevet av ' : 'Mål slettet av '}
                <span>{identitetMap(erVeileder, gjeldendeMal.endretAv)}</span>
            </span>
            {` ${formaterDatoEllerTidSiden(gjeldendeMal.dato)}`}
            <CustomBodyLong formatLinebreaks formatLinks>
                {gjeldendeMal.mal}
            </CustomBodyLong>
        </article>
    );
}

const MalHistorikk = () => {
    const historiskeMal = useSelector(selectMalListe, shallowEqual);
    const erVeileder = useErVeileder();

    if (historiskeMal.length === 0) {
        return null;
    }

    return (
        <Accordion>
            <Accordion.Item>
                <Accordion.Header>
                    <Heading level="2" size="small" className="text-ax-text-neutral">
                        Tidligere lagrede mål
                    </Heading>
                </Accordion.Header>
                <Accordion.Content>{historiskeMal.map((m: Mal) => malListeVisning(m, erVeileder))}</Accordion.Content>
            </Accordion.Item>
        </Accordion>
    );
};

export default MalHistorikk;
