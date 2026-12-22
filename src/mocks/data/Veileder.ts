import { mockAktivEnhet } from '../utils';

export const veilederMe = {
    ident: 'Z123456',
    navn: 'Ruben, Røde',
    fornavn: 'Røde',
    etternavn: 'Ruben',
};

export const enhetsveiledere = {
    enhet: { enhetId: mockAktivEnhet, navn: 'Nav Test' },
    veilederListe: [
        veilederMe,
        {
            ident: 'Z987654',
            navn: 'Andersen, Anna',
            fornavn: 'Anna',
            etternavn: 'Andersen',
        },
        { ident: 'Z100001', navn: 'Nilsen, Nora', fornavn: 'Nora', etternavn: 'Nilsen' },
        { ident: 'Z100002', navn: 'Berg, Bjørn', fornavn: 'Bjørn', etternavn: 'Berg' },
        { ident: 'Z100003', navn: 'Ali, Amina', fornavn: 'Amina', etternavn: 'Ali' },
        { ident: 'Z100004', navn: 'Moen, Mats', fornavn: 'Mats', etternavn: 'Moen' },
        { ident: 'Z100005', navn: 'Olsen, Oda', fornavn: 'Oda', etternavn: 'Olsen' },
        { ident: 'Z100006', navn: 'Solheim, Sara', fornavn: 'Sara', etternavn: 'Solheim' },
    ],
};

export const medarbeidere = [
    ...enhetsveiledere.veilederListe.map(({ navn, ident }) => ({
        navn,
        navIdent: ident,
        enheter: [enhetsveiledere.enhet.enhetId],
    })),
    { navn: 'Hansen, Hedda', navIdent: 'Z111111', enheter: ['5678'] },
    { navn: 'Nordmann, Ola', navIdent: 'Z200001', enheter: ['0301'] },
    { navn: 'Nordmann, Kari', navIdent: 'Z200002', enheter: ['0301'] },
    { navn: 'Johansen, Jonas', navIdent: 'Z200003', enheter: ['1201'] },
    { navn: 'Larsen, Lise', navIdent: 'Z200004', enheter: ['5001'] },
    { navn: 'Ahmed, Amir', navIdent: 'Z200005', enheter: ['1101'] },
    { navn: 'Dahl, Dina', navIdent: 'Z200006', enheter: ['4601'] },
    { navn: 'Eriksen, Emil', navIdent: 'Z200007', enheter: ['1804'] },
    { navn: 'Singh, Simran', navIdent: 'Z200008', enheter: ['3201'] },
    { navn: 'Pedersen, Per', navIdent: 'Z200009', enheter: ['1506'] },
    { navn: 'Ødegård, Åse', navIdent: 'Z200010', enheter: ['4204'] },
];
