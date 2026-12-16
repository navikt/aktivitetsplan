import React from 'react';
import { useSelector } from 'react-redux';
import { Params, useMatches } from 'react-router';

import { RootState } from '../store/rootReducer';
import { useErVeileder } from '../Provider';

interface RouteHandle {
    sidetittel?: string | ((params: Params, state: RootState) => string | undefined);
}

const RuteSidetittel = () => {
    const matches = useMatches();
    const erVeileder = useErVeileder();

    // Dypeste rute som har definert sidetittel i handle
    const match = [...matches].reverse().find((m) => (m.handle as RouteHandle | undefined)?.sidetittel);
    const sidetittel = (match?.handle as RouteHandle | undefined)?.sidetittel;

    const tittel = useSelector((state: RootState) =>
        typeof sidetittel === 'function' ? sidetittel(match!.params, state) : sidetittel,
    );

    return erVeileder || !tittel ? null : <title>{`${tittel} - Aktivitetsplan`}</title>;
};

export default RuteSidetittel;
