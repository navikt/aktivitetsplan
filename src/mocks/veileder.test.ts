import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { fetchEnhetsveiledere, sokMedarbeidere } from '../api/veilederAPI';
import { handlers } from './handlers';
import { mockAktivEnhet } from './utils';

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('mockede veiledere og medarbeidere', () => {
    it('returnerer flere veiledere på demoenheten', async () => {
        const veiledere = await fetchEnhetsveiledere(mockAktivEnhet);
        expect(veiledere.length).toBeGreaterThan(2);
        expect(veiledere).toEqual(expect.arrayContaining([
            expect.objectContaining({ navn: 'Andersen, Anna', ident: 'Z987654' }),
            expect.objectContaining({ navn: 'Nilsen, Nora', ident: 'Z100001' }),
        ]));
    });

    it.each(['Ola Nordmann', 'NORDMANN, OLA', 'Z200001'])('finner medarbeideren ved søk på %s', async (soketekst) => {
        const treff = await sokMedarbeidere(soketekst);
        expect(treff).toEqual([
            { navn: 'Nordmann, Ola', navIdent: 'Z200001', enheter: ['0301'] },
        ]);
    });

    it('inkluderer enhetens veiledere i søk blant alle medarbeidere', async () => {
        expect(await sokMedarbeidere('Nora')).toEqual([
            { navn: 'Nilsen, Nora', navIdent: 'Z100001', enheter: [mockAktivEnhet] },
        ]);
    });

    it('returnerer en tom liste når ingen medarbeidere matcher', async () => {
        expect(await sokMedarbeidere('Ingen treff')).toEqual([]);
    });
});
