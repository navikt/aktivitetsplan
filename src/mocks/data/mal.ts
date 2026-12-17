import { DefaultBodyType, StrictRequest } from 'msw';

import { Mal } from '../../datatypes/oppfolgingTypes';
import { erEksternBruker, ingenMal } from '../demo/localStorage';

let maler: Mal[] = [
    {
        mal: 'Jeg vil bli stor og sterk',
        endretAv: 'BRUKER',
        dato: '2017-12-31T09:46:10.971+01:00',
    },
    {
        mal: 'Jeg vil bli frisk og jobbe i butikk',
        endretAv: 'NAV',
        dato: '2020-10-09T09:32:10.971+01:00',
    },
    {
        mal: 'Jeg vil bli sjørøver',
        endretAv: 'BRUKER',
        dato: new Date().toISOString(),
    },
];

const tomMal: Mal = { dato: undefined, endretAv: 'VEILEDER', mal: undefined };

maler = ingenMal() ? [] : maler;

export function malListe() {
    return maler;
}

export function sisteMal() {
    if (maler.length === 0) return tomMal;
    return maler[maler.length - 1];
}

export async function opprettMal(req: StrictRequest<DefaultBodyType>) {
    const body = (await req.json()) as { maalInnhold: { maal: string } };

    const nyMal = {
        mal: body.maalInnhold.maal,
        endretAv: erEksternBruker() ? 'BRUKER' : 'VEILEDER',
        dato: new Date().toISOString(),
    } as Mal;
    maler.push(nyMal);
    return nyMal;
}
