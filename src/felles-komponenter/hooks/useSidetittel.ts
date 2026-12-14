import { useEffect } from 'react';

import { useErVeileder } from '../../Provider';

const STANDARD_SIDETITTEL = "Aktivitetsplan";

export default function useSidetittel(tittel?: string) {
    const erVeileder = useErVeileder();

    useEffect(() => {

        if (erVeileder || !tittel) return;

        const forrigeTittel = document.title;
        document.title = `${tittel} - ${STANDARD_SIDETITTEL}`;

        return () => {
            document.title = forrigeTittel;
        };

    }, [tittel, erVeileder]);
}
