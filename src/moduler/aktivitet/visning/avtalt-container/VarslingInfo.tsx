import { BodyShort, ReadMore } from '@navikt/ds-react';
import React from 'react';

const VarslingInfo = () => (
    <div className="mt-8">
        <ReadMore header="Brukeren mottar sms eller e-post (se KRR) med en lenke til aktiviteten">
            <BodyShort className="mb-4">
                På aktiviteten vil bruker se forhåndsorienteringen og en knapp for å bekrefte at en har lest.
            </BodyShort>
            <BodyShort>
                Hvis ikke brukeren leser beskjeden innen 7 dager, så blir de revarslet.
            </BodyShort>
        </ReadMore>
    </div>
);

export default VarslingInfo;
