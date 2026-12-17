import { render as renderWithTestingLibrary, screen, within } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

import { MotedeltakerRolle } from '../../../../datatypes/internAktivitetTypes';
import { enMoteAktivitet } from '../../../../mocks/fixtures/moteAktivitetFixtures';
import MoteDetaljer from './MoteDetaljer';
import { ErVeilederContext } from '../../../../Provider';

const render = (node: React.ReactNode, erVeileder = true) => {
    return renderWithTestingLibrary(<ErVeilederContext.Provider value={erVeileder}>{node}</ErVeilederContext.Provider>);
};

describe('MoteDetaljer', () => {
    it.each([
        { erVeileder: true, rolle: 'Bruker' },
        { erVeileder: false, rolle: '' },
    ])('viser lagret brukernavn, men rollen bare for veileder (erVeileder=$erVeileder)', ({ erVeileder, rolle }) => {
        render(
            <MoteDetaljer
                aktivitet={enMoteAktivitet({
                    motedeltakere: [{ navn: 'Lagret Bruker', roller: [MotedeltakerRolle.BRUKER] }],
                })}
            />,
            erVeileder,
        );

        const tabell = within(screen.getByRole('table', { name: 'Deltakere' }));
        expect(tabell.getAllByRole('cell').map((celle) => celle.textContent)).toEqual(['Lagret Bruker', rolle]);
    });

    it('viser bruker, veiledere og øvrige deltakere i riktig rekkefølge i tabellen', () => {
        render(
            <MoteDetaljer
                aktivitet={enMoteAktivitet({
                    motedeltakere: [
                        {
                            navn: 'Test Arbeidsgiver',
                            roller: [MotedeltakerRolle.ARBEIDSGIVER, MotedeltakerRolle.MENTOR_FADDER],
                        },
                        { navn: 'Test Veileder', roller: [MotedeltakerRolle.VEILEDER] },
                        { navn: 'Lagret Bruker', roller: [MotedeltakerRolle.BRUKER] },
                        { navn: 'Test Tolk', roller: [MotedeltakerRolle.TOLK] },
                        {
                            navn: 'Ekstra Veileder',
                            roller: [MotedeltakerRolle.VEILEDER, MotedeltakerRolle.JOBBSPESIALIST],
                        },
                    ],
                })}
            />,
        );

        expect(screen.getByRole('heading', { name: 'Deltakere' })).toBeInTheDocument();
        const tabell = within(screen.getByRole('table', { name: 'Deltakere' }));
        expect(tabell.getAllByRole('columnheader').map((celle) => celle.textContent)).toEqual(['Navn', 'Roller']);
        expect(
            tabell
                .getAllByRole('row')
                .slice(1)
                .map((rad) =>
                    within(rad)
                        .getAllByRole('cell')
                        .map((celle) => celle.textContent),
                ),
        ).toEqual([
            ['Lagret Bruker', 'Bruker'],
            ['Test Veileder', 'Veileder'],
            ['Ekstra Veileder', 'Veileder, Jobbspesialist'],
            ['Test Arbeidsgiver', 'Arbeidsgiver, Mentor/Fadder'],
            ['Test Tolk', 'Tolk'],
        ]);
    });

    it.each(['', 'Test Tolk'])('viser en strek i stedet for tolkens navn for brukeren (navn: %s)', (navn) => {
        render(
            <MoteDetaljer
                aktivitet={enMoteAktivitet({
                    motedeltakere: [{ navn, roller: [MotedeltakerRolle.TOLK] }],
                })}
            />,
            false,
        );

        const tabell = within(screen.getByRole('table', { name: 'Deltakere' }));
        expect(tabell.getAllByRole('cell').map((celle) => celle.textContent)).toEqual(['—', 'Tolk']);
    });

    it.each([undefined, null, []])(
        'skjuler deltakerseksjonen når deltakerlisten er tom eller mangler (%s)',
        (motedeltakere) => {
            render(<MoteDetaljer aktivitet={enMoteAktivitet({ motedeltakere })} />);

            expect(screen.queryByRole('heading', { name: 'Deltakere' })).not.toBeInTheDocument();
            expect(screen.queryByRole('table', { name: 'Deltakere' })).not.toBeInTheDocument();
            expect(screen.queryByText('Bruker', { exact: true })).not.toBeInTheDocument();
        },
    );
});
