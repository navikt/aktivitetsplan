import { render, screen, within } from '@testing-library/react';
import { setupServer } from 'msw/node';
import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { lagNyAktivitet, oppdaterAktivitet } from '../api/aktivitetAPI';
import { hentAktiviteterGraphql, hentAktivitetGraphql } from '../api/aktivitetsplanGraphql';
import { MotedeltakerRolle, VeilarbAktivitetType } from '../datatypes/internAktivitetTypes';
import MoteDetaljer from '../moduler/aktivitet/visning/detaljer/MoteDetaljer';
import { mockTestAktiviteter, wrapAktivitet } from './aktivitet';
import { enMoteAktivitet } from './fixtures/moteAktivitetFixtures';
import { handlers } from './handlers';

const server = setupServer(...handlers);
const motedeltakere = [
    { navn: 'Test Bruker', roller: [MotedeltakerRolle.BRUKER] },
    { navn: 'Test Veileder', roller: [MotedeltakerRolle.VEILEDER] },
    { navn: 'Test Arbeidsgiver', roller: [MotedeltakerRolle.ARBEIDSGIVER, MotedeltakerRolle.MENTOR_FADDER] },
];

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Møtedeltakere i mockdata', () => {
    it('bevarer deltakere og metadata når aktiviteter pakkes inn', () => {
        const deltakereMedMetadata = motedeltakere.map((deltaker) => ({
            ...deltaker,
        }));

        expect(wrapAktivitet(enMoteAktivitet({ motedeltakere: deltakereMedMetadata })).motedeltakere).toEqual(
            deltakereMedMetadata,
        );
        expect(wrapAktivitet(enMoteAktivitet({ motedeltakere: [] })).motedeltakere).toEqual([]);
    });

    it('bevarer deltakerne på det forhåndsdefinerte mockmøtet', () => {
        const aktivitet = mockTestAktiviteter.find((aktivitet) => aktivitet.id === '6871');
        expect(aktivitet?.type).toBe(VeilarbAktivitetType.MOTE_TYPE);
        if (aktivitet?.type !== VeilarbAktivitetType.MOTE_TYPE) throw new Error('Forventet en møteaktivitet');

        expect(aktivitet.motedeltakere).toHaveLength(6);
        expect(aktivitet.motedeltakere?.some((deltaker) => deltaker.roller.includes(MotedeltakerRolle.BRUKER))).toBe(
            true,
        );
        expect(
            aktivitet.motedeltakere?.some((deltaker) => deltaker.roller.includes(MotedeltakerRolle.JOBBSPESIALIST)),
        ).toBe(true);
        expect(
            aktivitet.motedeltakere?.some((deltaker) => deltaker.roller.includes(MotedeltakerRolle.TILTAKSARRANGOR)),
        ).toBe(true);
    });

    it('returnerer deltakerne ved oppretting, redigering og henting, slik at de vises på kortet', async () => {
        const aktivitet = enMoteAktivitet({ motedeltakere });
        const opprettet = await lagNyAktivitet(aktivitet, aktivitet.oppfolgingsperiodeId);
        expect(opprettet).toHaveProperty('motedeltakere', motedeltakere);

        const endredeDeltakere = [
            motedeltakere[0],
            motedeltakere[1],
            { navn: 'Test Tolk', roller: [MotedeltakerRolle.TOLK] },
        ];
        if (opprettet.type !== VeilarbAktivitetType.MOTE_TYPE) throw new Error('Forventet en møteaktivitet');
        const oppdatert = await oppdaterAktivitet({ ...opprettet, motedeltakere: endredeDeltakere });
        expect(oppdatert).toHaveProperty('motedeltakere', endredeDeltakere);

        const alleAktiviteter = await hentAktiviteterGraphql();
        const fraListe = alleAktiviteter.data.perioder
            .flatMap((periode) => periode.aktiviteter)
            .find((aktivitet) => aktivitet.id === opprettet.id);
        expect(fraListe).toHaveProperty('motedeltakere', endredeDeltakere);

        const hentet = await hentAktivitetGraphql(opprettet.id);
        expect(hentet.data.aktivitet).toHaveProperty('motedeltakere', endredeDeltakere);
        render(<MoteDetaljer aktivitet={hentet.data.aktivitet} />);
        const tabell = within(screen.getByRole('table', { name: 'Deltakere' }));
        expect(tabell.getAllByRole('cell').map((celle) => celle.textContent)).toEqual([
            'Test Bruker',
            '',
            'Test Veileder',
            'Veileder',
            'Test Tolk',
            'Tolk',
        ]);
    });
});
