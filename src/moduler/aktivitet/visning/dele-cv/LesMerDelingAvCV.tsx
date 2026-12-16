import { BodyShort, ReadMore } from '@navikt/ds-react';
import React from 'react';

export const LesMerDelingAvCV = () => {
    return (
        <ReadMore header="Les om deling av CV">
            <BodyShort className="mb-6">
                Arbeidsgiveren får tilgang til CV-en dersom du gir samtykke til å dele og Nav deler den til
                arbeidsgiveren. En delt CV vil opphøre å eksistere for arbeidsgiver dersom du ikke lenger følges opp av
                Nav for å skaffe jobb, eller senest seks måneder etter at Nav sendte CV-en til arbeidsgiver.
            </BodyShort>
            <BodyShort>
                Hvis du angrer på at du ga samtykke til å dele CV så kan du snakke med din veileder som kan trekke
                delingen av CV-en, slik at arbeidsgiver ikke lenger har tilgang til den. Hvis du oppdaterer CV-en din så
                er det alltid den siste versjonen arbeidsgiver vil se.
            </BodyShort>
        </ReadMore>
    );
}
