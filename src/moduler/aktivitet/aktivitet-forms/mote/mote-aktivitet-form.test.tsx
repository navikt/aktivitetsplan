import { configureStore } from '@reduxjs/toolkit';
import { Modal } from '@navikt/ds-react';
import {
    RenderResult,
    fireEvent,
    render,
    screen,
    act,
    ByRoleMatcher,
    ByRoleOptions,
    within,
    waitFor,
    SelectorMatcherOptions,
    Matcher,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { addDays, addMinutes, differenceInMinutes, format, subYears } from 'date-fns';
import React from 'react';
import { Provider as ReduxProvider } from 'react-redux';

import { MOTE_TYPE } from '../../../../constant';
import rootReducer from '../../../../store/rootReducer';
import MoteAktivitetForm from './MoteAktivitetForm';
import { expect, Mock } from 'vitest';
import { AktivitetStatus, Kanal } from '../../../../datatypes/aktivitetTypes';
import { OppfolgingStatusResponse } from '../../../../api/veilarboppfolging';
import { enMoteAktivitet } from '../../../../mocks/fixtures/moteAktivitetFixtures';
import { MotedeltakerRolle, VeilarbAktivitetType } from '../../../../datatypes/internAktivitetTypes';
import { ErVeilederContext, FnrOgEnhetContext } from '../../../../Provider';
import { enhetsveiledere } from '../../../../mocks/data/Veileder';
import { oppfolgingsdperiodeAdapter } from '../../aktivitet-slice';
import { Status } from '../../../../store/createGenericSlice';

const initialState: any = {
    data: {
        oppfolging: {
            data: {
                oppfolging: {
                    erUnderOppfolging: true,
                },
            } as Partial<OppfolgingStatusResponse>,
        },
        aktiviteter: oppfolgingsdperiodeAdapter.getInitialState({ status: Status.OK, fulltNavn: 'Test Bruker' }),
        veileder: {
            data: { fornavn: 'Test', etternavn: 'Veileder' },
        },
    },
};

const dirtyRef = { current: false };
const store = configureStore({ reducer: rootReducer, preloadedState: initialState as any });

afterEach(() => vi.restoreAllMocks());

const velgDeltakerrolle = async (user: ReturnType<typeof userEvent.setup>, rolle: string) => {
    await user.click(screen.getByRole('button', { name: 'Legg til deltaker' }));
    await user.click(screen.getByRole('menuitem', { name: rolle }));
    await waitFor(() =>
        expect(document.activeElement).toHaveAttribute(
            'name',
            expect.stringMatching(/^(deltakere|veiledere)\.\d+\.navn$/),
        ),
    );
};

function mountWithIntl(node: any, erVeileder = true, testStore = store): RenderResult {
    return render(
        <ErVeilederContext.Provider value={erVeileder}>
            <ReduxProvider store={testStore}>{node}</ReduxProvider>
        </ErVeilederContext.Provider>,
    );
}

const fillForm = () => {
    fireEvent.change(screen.getByLabelText<HTMLInputElement>('Tema for møtet (obligatorisk)'), {
        target: { value: 'Møte med Nav' },
    });
    fireEvent.change(screen.getByLabelText<HTMLInputElement>('Dato (obligatorisk)'), {
        target: { value: '21.09.2029' },
    });
    const klokkeslett = new Date('2023-09-20T06:00:00.000Z').getHours();
    fireEvent.change(screen.getByLabelText<HTMLInputElement>('Klokkeslett (obligatorisk)'), {
        target: { value: '0' + klokkeslett + ':00' },
    });
    fireEvent.change(screen.getByLabelText<HTMLInputElement>('Møteform (obligatorisk)'), {
        target: { value: Kanal.TELEFON },
    });
    fireEvent.change(
        screen.getByLabelText<HTMLInputElement>('Møtested eller annen praktisk informasjon (obligatorisk)'),
        { target: { value: 'Kontor' } },
    );
    fireEvent.change(screen.getByLabelText<HTMLInputElement>('Hensikt med møtet (obligatorisk)'), {
        target: { value: 'Møte med Nav' },
    });
    fireEvent.change(screen.getByLabelText<HTMLInputElement>('Forberedelser til møtet (valgfri)'));
};

const getLagreKnapp = (getByRole: (role: ByRoleMatcher, options?: ByRoleOptions | undefined) => HTMLElement) => {
    return getByRole('button', { name: 'Lagre' });
};
const getFormErrorsContainer = (
    getByText: (id: Matcher, options?: SelectorMatcherOptions | undefined) => HTMLElement,
) => {
    const errorBox = getByText('For å gå videre må du rette opp følgende:');
    return errorBox.parentElement!;
};

describe('MoteAktivitetForm', () => {
    it('Skal vise Du når brukeren selv er innlogget', () => {
        mountWithIntl(<MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />, false);

        expect(screen.getByLabelText('Bruker')).toHaveValue('Du');
        expect(screen.getByLabelText('Bruker')).toHaveAttribute('readonly');
    });

    it('Skal vise bruker og innlogget veileder som faste deltakere', () => {
        mountWithIntl(<MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />);

        expect(screen.getByLabelText('Bruker')).toHaveAttribute('readonly');
        expect(screen.getByLabelText('Bruker')).toHaveValue('Test Bruker');
        const brukerroller = within(screen.getByRole('list', { name: 'Roller for bruker' }));
        expect(brukerroller.getByText('Bruker')).toBeVisible();
        expect(screen.getByRole('combobox', { name: 'Veileder 1' })).toHaveValue('Test Veileder');
        expect(screen.queryByRole('button', { name: /Fjern/ })).not.toBeInTheDocument();
    });

    it('Skal legge til deltakere med flere roller og sende dem med skjemaet', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn((_data: unknown) => Promise.resolve());
        mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} />);
        fillForm();
        await user.selectOptions(screen.getByLabelText('Varighet (obligatorisk)'), '30');
        await user.click(screen.getByRole('button', { name: 'Legg til deltaker' }));
        expect(screen.queryByRole('row', { name: 'Deltaker 1' })).not.toBeInTheDocument();
        const ovrigeRoller = ['Tiltaksarrangør', 'Jobbspesialist', 'Tolk', 'Mentor/Fadder'];
        expect(screen.getAllByRole('menuitem').map((valg) => valg.textContent)).toEqual([
            'Arbeidsgiver',
            ...ovrigeRoller,
            'Veileder',
            'Medisinsk behandler',
            'Annet',
        ]);
        await user.click(screen.getByRole('menuitem', { name: 'Arbeidsgiver' }));
        await waitFor(() => expect(screen.getByLabelText('Deltakers navn')).toHaveFocus());
        await user.type(screen.getByLabelText('Deltakers navn'), '  Test Deltaker  ');
        const deltaker = within(screen.getByRole('row', { name: 'Deltaker 1' }));
        expect(deltaker.getByRole('button', { name: /Arbeidsgiver/ })).toBeVisible();
        await user.click(deltaker.getByRole('button', { name: 'Legg til rolle for deltaker 1' }));
        expect(screen.getAllByRole('menuitem').map((valg) => valg.textContent)).toEqual([
            ...ovrigeRoller,
            'Medisinsk behandler',
            'Annet',
        ]);
        await user.click(screen.getByRole('menuitem', { name: 'Mentor/Fadder' }));
        expect(deltaker.getByRole('button', { name: /Mentor\/Fadder/ })).toBeVisible();
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                motedeltakere: [
                    { navn: 'Test Bruker', roller: [MotedeltakerRolle.BRUKER] },
                    { navn: 'Test Veileder', roller: [MotedeltakerRolle.VEILEDER] },
                    {
                        navn: 'Test Deltaker',
                        roller: [MotedeltakerRolle.ARBEIDSGIVER, MotedeltakerRolle.MENTOR_FADDER],
                    },
                ],
            }),
        );
        expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('deltakere');
    });

    it('viser advarselen i samme rad som medisinsk behandler også når flere deltakere legges til', async () => {
        const user = userEvent.setup();
        mountWithIntl(<MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />);

        expect(screen.queryByText('Før du gjennomfører møtet')).not.toBeInTheDocument();
        await velgDeltakerrolle(user, 'Medisinsk behandler');

        expect(screen.getByText('Før du gjennomfører møtet')).toBeVisible();
        expect(
            screen.getByText(
                'Kontroller at Nav har rettslig grunnlag for å involvere medisinsk behandler i oppfølgingen. Dersom brukeren ikke mottar en ytelse etter folketrygdloven, må du avklare grunnlaget før møtet avtales eller gjennomføres.',
            ),
        ).toBeVisible();

        await velgDeltakerrolle(user, 'Arbeidsgiver');
        const table = screen.getByRole('table', { name: 'Deltakere' });
        const rows = Array.from(table.querySelectorAll('tbody tr'));
        const alertRow = screen.getByText('Før du gjennomfører møtet').closest('tr');
        expect(alertRow).toBe(screen.getByRole('row', { name: 'Deltaker 1' }));
        expect(alertRow?.querySelector('td')).toHaveAttribute('colspan', '3');
        expect(rows.indexOf(screen.getByRole('row', { name: 'Deltaker 2' }))).toBeGreaterThan(rows.indexOf(alertRow!));

        await user.click(screen.getByRole('button', { name: /Medisinsk behandler/ }));
        expect(screen.queryByText('Før du gjennomfører møtet')).not.toBeInTheDocument();
    });

    it('Skal kreve rolle når navn er fylt ut og lenke til rollefeltet fra feiloppsummeringen', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn(() => Promise.resolve());
        mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} />);
        fillForm();
        await user.selectOptions(screen.getByLabelText('Varighet (obligatorisk)'), '30');
        await velgDeltakerrolle(user, 'Arbeidsgiver');
        await user.type(screen.getByLabelText('Deltakers navn'), 'Test Deltaker');
        const fjernRolle = screen.getByRole('button', { name: /Arbeidsgiver/ });
        await user.click(fjernRolle);
        expect(fjernRolle).not.toBeInTheDocument();
        const leggTilRolle = screen.getByRole('button', { name: 'Legg til rolle for deltaker 1' });
        expect(leggTilRolle).toHaveFocus();
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByRole('link', { name: 'Du må velge minst én rolle for deltakeren' })).toHaveAttribute(
            'href',
            `#${leggTilRolle.id}`,
        );
    });

    it('Skal kreve navn når rolle er valgt og vise informasjon om tolk', async () => {
        const user = userEvent.setup();
        mountWithIntl(<MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />);
        const tolkInformasjon = screen.getByRole('button', { name: 'Om tolk som deltaker' });
        expect(tolkInformasjon).toHaveAttribute('aria-expanded', 'false');
        await user.click(tolkInformasjon);
        expect(tolkInformasjon).toHaveAttribute('aria-expanded', 'true');
        expect(
            screen.getByText('Du kan trygt legge til tolk. Navnet på tolk vises ikke for andre enn Nav.'),
        ).toBeVisible();
        await user.click(tolkInformasjon);
        expect(tolkInformasjon).toHaveAttribute('aria-expanded', 'false');
        await velgDeltakerrolle(user, 'Tolk');
        await user.click(screen.getByRole('button', { name: 'Lagre' }));
        expect(screen.getByRole('link', { name: 'Du må fylle ut navn på deltakeren' })).toHaveAttribute(
            'href',
            `#${screen.getByLabelText('Deltakers navn').id}`,
        );
    });

    it('Skal kreve navn også når siste rolle er fjernet og tillate lagring når raden fjernes', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn(() => Promise.resolve());
        mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} />);
        fillForm();
        await user.selectOptions(screen.getByLabelText('Varighet (obligatorisk)'), '30');
        await velgDeltakerrolle(user, 'Arbeidsgiver');
        await user.type(screen.getByLabelText('Deltakers navn'), 'Skal fjernes');
        await user.click(screen.getByRole('button', { name: 'Fjern deltaker 1' }));
        expect(screen.queryByDisplayValue('Skal fjernes')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Legg til deltaker' })).toHaveFocus();
        await user.keyboard('{Enter}{Escape}');
        expect(screen.queryByRole('row', { name: 'Deltaker 1' })).not.toBeInTheDocument();

        await velgDeltakerrolle(user, 'Arbeidsgiver');
        const deltaker = within(screen.getByRole('row', { name: 'Deltaker 1' }));
        await user.click(deltaker.getByRole('button', { name: /Arbeidsgiver/ }));
        await user.click(screen.getByRole('button', { name: 'Lagre' }));
        expect(onSubmit).not.toHaveBeenCalled();
        expect(deltaker.getByText('Du må fylle ut navn på deltakeren')).toBeVisible();
        await user.click(deltaker.getByRole('button', { name: 'Fjern deltaker 1' }));
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                motedeltakere: [
                    { navn: 'Test Bruker', roller: [MotedeltakerRolle.BRUKER] },
                    { navn: 'Test Veileder', roller: [MotedeltakerRolle.VEILEDER] },
                ],
            }),
        );
    });

    it.each([
        ['Arbeidsgiver', 'Deltaker 1', 'Du må fylle ut navn på deltakeren'],
        ['Veileder', 'Veileder 2', 'Du må fylle ut navn på veilederen'],
    ])(
        'Skal vente med å vise navnefeil for en ny rad med rollen %s til neste lagringsforsøk',
        async (rolle, rad, feil) => {
            const user = userEvent.setup();
            const onSubmit = vi.fn(() => Promise.resolve());
            mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} />);
            fillForm();
            await user.selectOptions(screen.getByLabelText('Varighet (obligatorisk)'), '30');
            const lagre = screen.getByRole('button', { name: 'Lagre' });

            await velgDeltakerrolle(user, rolle);
            await user.click(lagre);
            expect(screen.getByRole('link', { name: feil })).toBeVisible();
            await user.click(screen.getByRole('button', { name: `Fjern ${rad.toLowerCase()}` }));
            expect(screen.queryByText(feil)).not.toBeInTheDocument();

            await velgDeltakerrolle(user, rolle);
            const nyRad = within(screen.getByRole('row', { name: rad }));
            expect(nyRad.getByRole(rolle === 'Veileder' ? 'combobox' : 'textbox')).toHaveFocus();
            expect(screen.queryByText(feil)).not.toBeInTheDocument();
            await user.click(lagre);
            expect(nyRad.getByText(feil)).toBeVisible();
            if (rolle === 'Veileder') {
                expect(screen.getAllByRole('link', { name: feil })).not.toHaveLength(0);
            } else {
                expect(screen.getByRole('link', { name: feil })).toBeVisible();
            }
            expect(onSubmit).not.toHaveBeenCalled();
        },
    );

    it('Skal vise bruker, veiledere og øvrige deltakere i riktig rekkefølge uten duplikate rader', () => {
        const aktivitet = enMoteAktivitet({
            motedeltakere: [
                { navn: 'Test Arbeidsgiver', roller: [MotedeltakerRolle.ARBEIDSGIVER] },
                {
                    navn: 'Opprinnelig Veileder',
                    roller: [MotedeltakerRolle.VEILEDER, MotedeltakerRolle.JOBBSPESIALIST],
                },
                { navn: 'Lagret Veleider', roller: [MotedeltakerRolle.VEILEDER] },
            ],
        });
        mountWithIntl(
            <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} aktivitet={aktivitet} />,
        );
        expect(screen.getByRole('combobox', { name: 'Veileder 1' })).toHaveValue('Opprinnelig Veileder');
        expect(screen.getByRole('combobox', { name: 'Veileder 2' })).toHaveValue('Lagret Veleider');
        const deltakere = within(screen.getByRole('table', { name: 'Deltakere' }));
        expect(deltakere.getByRole('columnheader', { name: 'Navn' })).toBeVisible();
        expect(deltakere.getByRole('columnheader', { name: 'Roller' })).toBeVisible();
        expect(deltakere.getByRole('textbox', { name: 'Bruker' })).toHaveValue('Test Bruker');
        expect(deltakere.getByRole('combobox', { name: 'Veileder 1' })).toHaveValue('Opprinnelig Veileder');
        expect(deltakere.getByRole('combobox', { name: 'Veileder 2' })).toHaveValue('Lagret Veleider');
        expect(deltakere.getByRole('textbox', { name: 'Deltakers navn' })).toHaveValue('Test Arbeidsgiver');

        const veileder = within(deltakere.getByRole('row', { name: 'Veileder 1' }));
        expect(veileder.getByText('Veileder', { exact: true })).toBeVisible();
        expect(veileder.queryByRole('button', { name: /^Veileder\b/ })).not.toBeInTheDocument();
        expect(veileder.getByRole('button', { name: /Jobbspesialist/ })).toBeInTheDocument();
        const arbeidsgiverroller = within(deltakere.getByRole('list', { name: 'Roller for deltaker 1' }));
        const [forsteRolle] = arbeidsgiverroller.getAllByRole('listitem');
        expect(within(forsteRolle).getByRole('button', { name: /Arbeidsgiver/ })).toBeInTheDocument();
        expect(dirtyRef.current).toBe(false);
    });

    it('Skal kreve navn på alle veiledere før møtet kan lagres', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn(() => Promise.resolve());
        mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} />);
        fillForm();
        await user.selectOptions(screen.getByLabelText('Varighet (obligatorisk)'), '30');
        await velgDeltakerrolle(user, 'Veileder');
        const ekstraVeileder = screen.getByRole('combobox', { name: 'Veileder 2' });
        expect(ekstraVeileder).toHaveFocus();
        await user.type(ekstraVeileder, '  Ekstra Veileder  ');
        const ekstraRad = within(screen.getByRole('row', { name: 'Veileder 2' }));
        expect(ekstraRad.getByText('Veileder', { exact: true })).toBeVisible();
        await user.click(ekstraRad.getByRole('button', { name: 'Legg til rolle for veileder 2' }));
        await user.click(screen.getByRole('menuitem', { name: 'Jobbspesialist' }));
        expect(screen.queryByRole('button', { name: 'Fjern veileder 1' })).not.toBeInTheDocument();
        await velgDeltakerrolle(user, 'Veileder');
        await user.type(screen.getByRole('combobox', { name: 'Veileder 3' }), 'Skal fjernes');
        await user.click(screen.getByRole('button', { name: 'Fjern veileder 3' }));
        expect(ekstraVeileder).toHaveFocus();
        await velgDeltakerrolle(user, 'Veileder');
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(onSubmit).not.toHaveBeenCalled();
        const veilederUtenNavn = within(screen.getByRole('row', { name: 'Veileder 3' }));
        expect(veilederUtenNavn.getByText('Du må fylle ut navn på veilederen')).toBeVisible();
        await user.click(veilederUtenNavn.getByRole('button', { name: 'Fjern veileder 3' }));
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                motedeltakere: [
                    { navn: 'Test Bruker', roller: [MotedeltakerRolle.BRUKER] },
                    { navn: 'Test Veileder', roller: [MotedeltakerRolle.VEILEDER] },
                    { navn: 'Ekstra Veileder', roller: [MotedeltakerRolle.VEILEDER, MotedeltakerRolle.JOBBSPESIALIST] },
                ],
            }),
        );
    });

    it.each([
        {
            endreNavn: false,
            forventetNavn: 'Lagret Veileder',
        },
        {
            endreNavn: true,
            forventetNavn: 'Endret Veileder',
        },
    ])(
        'Skal bevare opprinnelige roller ved lagring (endret veiledernavn: $endreNavn)',
        async ({ endreNavn, forventetNavn }) => {
            const user = userEvent.setup();
            const onSubmit = vi.fn((_data: unknown) => Promise.resolve());
            const veileder = {
                navn: 'Lagret Veileder',
                roller: [MotedeltakerRolle.VEILEDER, MotedeltakerRolle.ANNET],
            };
            const bruker = {
                navn: 'Navn fra eldre respons',
                roller: [MotedeltakerRolle.BRUKER],
            };
            const deltakerMedSammeNavn = { navn: 'Lagret Veileder', roller: [MotedeltakerRolle.ARBEIDSGIVER] };
            const fraDato = addDays(new Date(), 1);
            mountWithIntl(
                <MoteAktivitetForm
                    onSubmit={onSubmit}
                    dirtyRef={dirtyRef}
                    aktivitet={enMoteAktivitet({
                        fraDato: fraDato.toISOString(),
                        tilDato: addMinutes(fraDato, 45).toISOString(),
                        motedeltakere: [bruker, veileder, deltakerMedSammeNavn],
                    })}
                />,
            );
            expect(screen.getByLabelText('Bruker')).toHaveValue('Test Bruker');
            if (endreNavn) {
                const veilederfelt = screen.getByRole('combobox', { name: 'Veileder 1' });
                await user.clear(veilederfelt);
                await user.type(veilederfelt, 'Endret Veileder');
                expect(veilederfelt).toHaveValue('Endret Veileder');
            }
            await user.click(screen.getByRole('button', { name: 'Lagre' }));

            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({
                    motedeltakere: [
                        { ...bruker, navn: 'Test Bruker' },
                        { ...veileder, navn: forventetNavn },
                        deltakerMedSammeNavn,
                    ],
                }),
            );
            expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('deltakere');
            expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('veiledere');
        },
    );

    it('Skal markere deltakerendringer som ulagret og kreve navn på veilederen', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn(() => Promise.resolve());
        mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} />);
        expect(dirtyRef.current).toBe(false);
        const veilederfelt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(veilederfelt);
        expect(dirtyRef.current).toBe(true);
        await user.click(screen.getByRole('button', { name: 'Lagre' }));
        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByRole('link', { name: 'Du må fylle ut navn på veilederen' })).toHaveAttribute(
            'href',
            '#veiledere.0.navn',
        );
    });

    it('Skal bevare veiledernavn når feltet mister fokus', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn(() => Promise.resolve());
        mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} />);
        fillForm();
        await user.selectOptions(screen.getByLabelText('Varighet (obligatorisk)'), '30');
        const veilederfelt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(veilederfelt);
        await user.type(veilederfelt, 'Endret Veileder');
        await user.tab();
        expect(veilederfelt).toHaveValue('Endret Veileder');
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                motedeltakere: [
                    { navn: 'Test Bruker', roller: [MotedeltakerRolle.BRUKER] },
                    { navn: 'Endret Veileder', roller: [MotedeltakerRolle.VEILEDER] },
                ],
            }),
        );
    });

    it('Skal lagre navnet til en veileder valgt fra listen', async () => {
        const hentVeiledere = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }));
        const user = userEvent.setup();
        const onSubmit = vi.fn(() => Promise.resolve());
        const fraDato = addDays(new Date(), 1);
        const aktivitet = enMoteAktivitet({
            fraDato: fraDato.toISOString(),
            tilDato: addMinutes(fraDato, 60).toISOString(),
            motedeltakere: [{ navn: 'Lagret Veileder', roller: [MotedeltakerRolle.VEILEDER] }],
        });
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} aktivitet={aktivitet} />
            </FnrOgEnhetContext.Provider>,
        );
        const veilederfelt = screen.getByRole('combobox', { name: 'Veileder 1' });
        expect(veilederfelt).toHaveValue('Lagret Veileder');
        await user.clear(veilederfelt);
        await user.type(veilederfelt, 'Andersen');
        await user.click(await screen.findByRole('option', { name: 'Andersen, Anna (Z987654)' }));
        expect(veilederfelt).toHaveValue('Andersen, Anna');
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                motedeltakere: [
                    { navn: 'Test Bruker', roller: [MotedeltakerRolle.BRUKER] },
                    { navn: 'Andersen, Anna', roller: [MotedeltakerRolle.VEILEDER] },
                ],
            }),
        );
        expect(hentVeiledere).toHaveBeenCalledWith(expect.stringContaining('/enhet/1234/veiledere'), expect.anything());
    });

    it('posisjonerer søkepopoveren relativt til feltet i en modal', async () => {
        vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (this: HTMLDialogElement) {
            this.setAttribute('open', '');
        });
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }));
        const user = userEvent.setup();
        mountWithIntl(
            <Modal open onClose={() => {}} aria-label="Møte">
                <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                    <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />
                </FnrOgEnhetContext.Provider>
            </Modal>,
        );
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Han');
        const knapp = await screen.findByRole('button', { name: 'Søk i hele Nav for veileder 1' });
        const popover = knapp.closest('.aksel-popover');
        expect(popover).toHaveStyle({ position: 'absolute' });
        expect(popover).toHaveClass('w-full');
        expect(popover?.parentElement).toHaveClass('relative');
        expect(popover?.parentElement).toContainElement(felt);
    });

    it('søker etter og lagrer en medarbeider utenfor enheten', async () => {
        const fetchMock = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }))
            .mockResolvedValueOnce(new Response(JSON.stringify([{ navn: 'Hansen, Hedda', navIdent: 'Z111111', enheter: ['5678'] }]), { status: 200 }));
        const user = userEvent.setup();
        const onSubmit = vi.fn(() => Promise.resolve());
        const fraDato = addDays(new Date(), 1);
        const aktivitet = enMoteAktivitet({ fraDato: fraDato.toISOString(), tilDato: addMinutes(fraDato, 60).toISOString() });
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} aktivitet={aktivitet} />
            </FnrOgEnhetContext.Provider>,
        );
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Han');
        expect(await screen.findByText('Ingen treff på enheten.')).toBeVisible();
        expect(felt).toHaveAttribute('aria-expanded', 'false');
        await user.click(screen.getByRole('button', { name: 'Søk i hele Nav for veileder 1' }));
        expect(await screen.findByRole('option', { name: 'Hansen, Hedda (Z111111)' })).toBeVisible();
        expect(felt).toHaveFocus();
        expect(felt).toHaveAttribute('aria-expanded', 'true');
        expect(fetchMock).toHaveBeenNthCalledWith(2, expect.stringContaining('/veileder/sok'), expect.objectContaining({
            method: 'post',
            body: JSON.stringify({ soketekst: 'Han' }),
        }));
        await user.keyboard('{ArrowDown}{Enter}');
        expect(felt).toHaveValue('Hansen, Hedda');
        await user.click(screen.getByRole('button', { name: 'Lagre' }));
        expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
            motedeltakere: expect.arrayContaining([expect.objectContaining({ navn: 'Hansen, Hedda', roller: [MotedeltakerRolle.VEILEDER] })]),
        }));
    });

    it.each([
        ['ingen treff', 200, [], 'Fant ingen medarbeidere i Nav.'],
        ['serverfeil', 502, {}, 'Kunne ikke søke etter medarbeidere. Prøv igjen.'],
        ['ugyldig respons', 200, {}, 'Kunne ikke søke etter medarbeidere. Prøv igjen.'],
    ])('viser %s ved utvidet søk og beholder fritekst', async (_, status, respons, melding) => {
        const fetchMock = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }))
            .mockResolvedValueOnce(new Response(JSON.stringify(respons), { status }));
        const user = userEvent.setup();
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />
            </FnrOgEnhetContext.Provider>,
        );
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Ha');
        const knapp = await screen.findByRole('button', { name: 'Søk i hele Nav for veileder 1' });
        expect(knapp).toBeDisabled();
        expect(fetchMock).toHaveBeenCalledTimes(1);
        await user.type(felt, 'n');
        await user.click(knapp);
        expect(await screen.findByText(melding)).toBeVisible();
        expect(felt).toHaveValue('Han');
    });

    it('tilbyr ikke utvidet søk når det finnes treff på enheten', async () => {
        const fetchMock = vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }));
        const user = userEvent.setup();
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />
            </FnrOgEnhetContext.Provider>,
        );
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Andersen');
        expect(await screen.findByRole('option', { name: 'Andersen, Anna (Z987654)' })).toBeVisible();
        expect(felt).toHaveAttribute('aria-expanded', 'true');
        expect(screen.queryByRole('button', { name: 'Søk i hele Nav for veileder 1' })).not.toBeInTheDocument();
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('tilbyr ikke medarbeidersøk på eksternflaten', async () => {
        const fetchMock = vi.spyOn(globalThis, 'fetch');
        const user = userEvent.setup();
        mountWithIntl(<MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />, false);
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Hansen');
        expect(screen.queryByRole('button', { name: /Søk i hele Nav/ })).not.toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('holder søk for flere veiledere adskilt', async () => {
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }))
            .mockResolvedValueOnce(new Response(JSON.stringify([{ navn: 'Hansen, Hedda', navIdent: 'Z111111', enheter: [] }]), { status: 200 }));
        const user = userEvent.setup();
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />
            </FnrOgEnhetContext.Provider>,
        );
        const forste = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(forste);
        await user.type(forste, 'Han');
        await velgDeltakerrolle(user, 'Veileder');
        const andre = screen.getByRole('combobox', { name: 'Veileder 2' });
        await user.type(andre, 'Han');
        await user.click(await screen.findByRole('button', { name: 'Søk i hele Nav for veileder 2' }));
        await user.click(await screen.findByRole('option', { name: 'Hansen, Hedda (Z111111)' }));
        expect(forste).toHaveValue('Han');
        expect(andre).toHaveValue('Hansen, Hedda');
        expect(screen.queryByRole('button', { name: 'Søk i hele Nav for veileder 1' })).not.toBeInTheDocument();
        await user.click(forste);
        expect(await screen.findByRole('button', { name: 'Søk i hele Nav for veileder 1' })).toBeVisible();
    });

    it('lar brukeren nå søkeknappen med Tab og søke med Enter', async () => {
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }))
            .mockResolvedValueOnce(new Response(JSON.stringify([{ navn: 'Hansen, Hedda', navIdent: 'Z111111', enheter: [] }]), { status: 200 }));
        const user = userEvent.setup();
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />
            </FnrOgEnhetContext.Provider>,
        );
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Han');
        const knapp = await screen.findByRole('button', { name: 'Søk i hele Nav for veileder 1' });
        expect(knapp.closest('.aksel-popover')).not.toBeNull();
        expect(knapp.closest('[role="listbox"]')).toBeNull();
        expect(felt).toHaveAccessibleDescription(/Ingen treff på enheten\. Trykk Tab for å søke i hele Nav\./);
        await user.tab();
        expect(knapp).toHaveFocus();
        await user.keyboard('{Enter}');
        expect(await screen.findByRole('option', { name: 'Hansen, Hedda (Z111111)' })).toBeVisible();
        expect(felt).toHaveFocus();
    });

    it('lukker popupen med Escape uten å miste søketeksten', async () => {
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }));
        const user = userEvent.setup();
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />
            </FnrOgEnhetContext.Provider>,
        );
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Han');
        await user.tab();
        expect(screen.getByRole('button', { name: 'Søk i hele Nav for veileder 1' })).toHaveFocus();
        await user.keyboard('{Escape}');
        expect(felt).toHaveFocus();
        expect(felt).toHaveValue('Han');
        expect(screen.queryByRole('button', { name: 'Søk i hele Nav for veileder 1' })).not.toBeInTheDocument();
        await user.type(felt, 's');
        expect(screen.getByRole('button', { name: 'Søk i hele Nav for veileder 1' })).toBeVisible();
    });

    it('viser treff fra hele Nav selv når navnet står i en annen rekkefølge', async () => {
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }))
            .mockResolvedValueOnce(new Response(JSON.stringify([{ navn: 'Nordmann, Ola', navIdent: 'Z200001', enheter: [] }]), { status: 200 }));
        const user = userEvent.setup();
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />
            </FnrOgEnhetContext.Provider>,
        );
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Ola Nordmann');
        await user.click(await screen.findByRole('button', { name: 'Søk i hele Nav for veileder 1' }));
        await user.click(await screen.findByRole('option', { name: 'Nordmann, Ola (Z200001)' }));
        expect(felt).toHaveValue('Nordmann, Ola');
    });

    it('stjeler ikke fokus når søkeresultater kommer etter at brukeren har gått videre', async () => {
        let svar!: (response: Response) => void;
        const ventendeSvar = new Promise<Response>((resolve) => { svar = resolve; });
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }))
            .mockReturnValueOnce(ventendeSvar);
        const user = userEvent.setup();
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />
            </FnrOgEnhetContext.Provider>,
        );
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Han');
        await user.click(await screen.findByRole('button', { name: 'Søk i hele Nav for veileder 1' }));
        const annetFelt = screen.getByLabelText('Tema for møtet (obligatorisk)');
        await user.click(annetFelt);
        await act(async () => svar(new Response(JSON.stringify([{ navn: 'Hansen, Hedda', navIdent: 'Z111111', enheter: [] }]), { status: 200 })));
        expect(annetFelt).toHaveFocus();
        await user.click(felt);
        expect(await screen.findByRole('option', { name: 'Hansen, Hedda (Z111111)' })).toBeVisible();
    });

    it('viser ikke søkeresultater for en søketekst som er endret mens søket pågår', async () => {
        let svar!: (response: Response) => void;
        const ventendeSvar = new Promise<Response>((resolve) => { svar = resolve; });
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(enhetsveiledere), { status: 200 }))
            .mockReturnValueOnce(ventendeSvar);
        const user = userEvent.setup();
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />
            </FnrOgEnhetContext.Provider>,
        );
        const felt = screen.getByRole('combobox', { name: 'Veileder 1' });
        await user.clear(felt);
        await user.type(felt, 'Han');
        await user.click(await screen.findByRole('button', { name: 'Søk i hele Nav for veileder 1' }));
        expect(screen.getByText('Søker etter medarbeidere …')).toBeVisible();
        await user.clear(felt);
        await user.type(felt, 'Anne');
        await act(async () => svar(new Response(JSON.stringify([{ navn: 'Hansen, Hedda', navIdent: 'Z111111', enheter: [] }]), { status: 200 })));
        expect(screen.queryByRole('option', { name: 'Hansen, Hedda (Z111111)' })).not.toBeInTheDocument();
        expect(felt).toHaveValue('Anne');
    });

    it.each([
        ['ugyldig respons', { status: 200, body: { veilederListe: {} } }],
        ['serverfeil', { status: 500, body: {} }],
    ])('Skal beholde fritekst når veilederoppslag gir %s', async (_, { status, body }) => {
        const hentVeiledere = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
        const user = userEvent.setup();
        const onSubmit = vi.fn(() => Promise.resolve());
        const fraDato = addDays(new Date(), 1);
        const aktivitet = enMoteAktivitet({
            fraDato: fraDato.toISOString(),
            tilDato: addMinutes(fraDato, 60).toISOString(),
            motedeltakere: [{ navn: 'Lagret Veileder', roller: [MotedeltakerRolle.VEILEDER] }],
        });
        mountWithIntl(
            <FnrOgEnhetContext.Provider value={{ fnr: undefined, aktivEnhet: '1234' }}>
                <MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} aktivitet={aktivitet} />
            </FnrOgEnhetContext.Provider>,
        );

        await waitFor(() => expect(hentVeiledere).toHaveBeenCalled());
        const veilederfelt = screen.getByRole('combobox', { name: 'Veileder 1' });
        expect(veilederfelt).toHaveValue('Lagret Veileder');
        await user.clear(veilederfelt);
        await user.type(veilederfelt, 'Fritekst Veileder');
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                motedeltakere: [
                    { navn: 'Test Bruker', roller: [MotedeltakerRolle.BRUKER] },
                    { navn: 'Fritekst Veileder', roller: [MotedeltakerRolle.VEILEDER] },
                ],
            }),
        );
    });

    it('Skal vise error summary når man submitter uten å oppgi påkrevde verdier', async () => {
        const { queryByText, getByText, getByRole } = mountWithIntl(
            <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} />,
        );
        expect(queryByText('For å gå videre må du rette opp følgende')).toBeNull();
        const lagreKnapp = getLagreKnapp(getByRole);

        await act(() => lagreKnapp.click());

        const errorBoxContainer = getFormErrorsContainer(getByText);
        within(errorBoxContainer).getByText('For å gå videre må du rette opp følgende:');
        within(errorBoxContainer).getByText('Du må fylle ut tema for møtet');
        within(errorBoxContainer).getByText('Du må fylle ut møtested eller annen praktisk informasjon');
        within(errorBoxContainer).getByText('Dato må fylles ut');
    });
    it.skip('Skal ikke vise feil når obligatoriske felter er oppgitt', () => {
        const aktivitet = {
            tittel: 'Dette er en test',
            fraDato: addDays(new Date(), 1).toISOString(),
            tilDato: addMinutes(addDays(new Date(), 1), 45).toISOString(),
            type: MOTE_TYPE,
            adresse: 'Slottet',
            kanal: 'OPPMOTE',
            beskrivelse: 'jfioew',
            forberedelser: 'jfioewjfe',
            erAvtalt: false,
        };
        render(
            <ReduxProvider store={store}>
                <MoteAktivitetForm
                    onSubmit={() => Promise.resolve()}
                    dirtyRef={dirtyRef}
                    aktivitet={aktivitet as any}
                />
            </ReduxProvider>,
        );

        fireEvent.click(screen.getByText('Lagre'));
        expect(screen.queryByText('Feiloppsummering')).toBeNull();
    });

    it.each(['forberedelser', '', undefined])(
        'Skal kunne legge til deltakere på et tidligere møte med forberedelser %s uten å endre møtetidspunktet',
        async (forberedelser) => {
            const user = userEvent.setup();
            const onSubmit = vi.fn(() => Promise.resolve());
            const fraDato = subYears(new Date(), 1);
            fraDato.setHours(12, 0, 0, 0);
            const aktivitet = enMoteAktivitet({
                fraDato: fraDato.toISOString(),
                tilDato: addMinutes(fraDato, 45).toISOString(),
                forberedelser,
            });
            mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} aktivitet={aktivitet} />);

            expect(screen.getByRole('heading', { name: 'Møtetidspunkt passert' })).toBeVisible();
            expect(screen.getByText('Bare deltakere kan endres etter at møtetidspunktet er passert.')).toBeVisible();
            await velgDeltakerrolle(user, 'Arbeidsgiver');
            await user.type(screen.getByLabelText('Deltakers navn'), 'Ny Deltaker');
            await user.click(screen.getByRole('button', { name: 'Lagre' }));

            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({
                    tittel: aktivitet.tittel,
                    kanal: aktivitet.kanal,
                    beskrivelse: aktivitet.beskrivelse,
                    forberedelser: aktivitet.forberedelser,
                    adresse: aktivitet.adresse,
                    fraDato: aktivitet.fraDato,
                    tilDato: aktivitet.tilDato,
                    motedeltakere: [
                        { navn: 'Test Bruker', roller: [MotedeltakerRolle.BRUKER] },
                        { navn: 'Test Veileder', roller: [MotedeltakerRolle.VEILEDER] },
                        { navn: 'Ny Deltaker', roller: [MotedeltakerRolle.ARBEIDSGIVER] },
                    ],
                }),
            );
        },
    );

    it.each([
        ['nye møter', undefined],
        ['fremtidige møter', addDays(new Date(), 1)],
    ])('Skal avvise en ny dato i fortiden for %s', async (_, opprinneligDato) => {
        const onSubmit = vi.fn(() => Promise.resolve());
        const aktivitet = opprinneligDato
            ? enMoteAktivitet({
                  fraDato: opprinneligDato.toISOString(),
                  tilDato: addMinutes(opprinneligDato, 45).toISOString(),
              })
            : undefined;
        const { getByText } = mountWithIntl(
            <MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} aktivitet={aktivitet} />,
        );
        fillForm();
        fireEvent.change(screen.getByLabelText('Varighet (obligatorisk)'), { target: { value: '45' } });
        fireEvent.change(screen.getByLabelText('Dato (obligatorisk)'), {
            target: { value: format(subYears(new Date(), 1), 'dd.MM.yyyy') },
        });

        await act(async () => {
            fireEvent.click(screen.getByText('Lagre'));
        });

        const errorBoxContainer = getFormErrorsContainer(getByText);
        within(errorBoxContainer).getByText('Dato kan ikke være tilbake i tid');
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('Skal populere felter når aktivitet er satt', () => {
        const aktivitet = {
            ...enMoteAktivitet(),
            tittel: 'Dette er en test',
            opprettetDato: '2019-08-31T05:00:00.000Z',
            fraDato: '2019-08-31T05:00:00.000Z',
            tilDato: '2019-08-31T06:00:00.000Z',
            adresse: 'Slottet',
        };
        const { getByDisplayValue } = mountWithIntl(
            <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} aktivitet={aktivitet} />,
        );

        getByDisplayValue(aktivitet.tittel);
        const date = new Date(aktivitet.fraDato);
        getByDisplayValue(`${date.getDate()}.${'' + (date.getMonth() + 1)}.${date.getFullYear()}`);
        getByDisplayValue('1 time');
        getByDisplayValue(aktivitet.adresse);
    });

    it('Skal ikke populere beskrivelse(hensikt) med defaultverdi når man endrer', () => {
        const aktivitet = {
            ...enMoteAktivitet(),
            beskrivelse: 'Dette er en beskrivelse',
        };
        mountWithIntl(
            <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} aktivitet={aktivitet} />,
        );
        screen.getByDisplayValue('Dette er en beskrivelse');
    });

    it('Skal validere form', async () => {
        const expectedResult = {
            adresse: 'Kontor',
            avtalt: false,
            beskrivelse: 'Møte med Nav',
            // dato: new Date('2023-09-20T22:00:00.000Z'),
            forberedelser: '',
            //  fraDato: '2023-09-21T06:00:00.000Z',
            kanal: 'TELEFON',
            status: 'PLANLAGT',
            // tilDato: '2023-09-21T06:30:00.000Z',
            tittel: 'Møte med Nav',
            varighet: 30,
        };

        const onFormSumbitMock: Mock = vi.fn(() => Promise.resolve());
        const { getByText, queryByText, getByLabelText, getByRole } = mountWithIntl(
            <MoteAktivitetForm onSubmit={onFormSumbitMock} dirtyRef={dirtyRef} />,
        );
        fillForm();
        fireEvent.change(getByLabelText('Varighet (obligatorisk)'), {
            target: { value: '30' },
        });

        const lagreKnapp = getByRole('button', { name: 'Lagre' });
        expect(lagreKnapp).not.toBeDisabled();

        await act(async () => {
            fireEvent.click(getByText('Lagre'));
        });

        expect(queryByText('For å gå videre må du rette opp følgende:')).not.toBeInTheDocument();
        expect(onFormSumbitMock).toHaveBeenCalled();
        const lastcall = onFormSumbitMock.mock.lastCall![0];
        const { fraDato, tilDato, varighet }: { fraDato: Date; tilDato: Date; varighet: number } = lastcall;
        expect(differenceInMinutes(new Date(tilDato), new Date(fraDato))).toBe(varighet);
        expect(lastcall).toEqual(expect.objectContaining(expectedResult));
    });

    it('Skal selekte riktig varighet', async () => {
        const mock: Mock = vi.fn(() => Promise.resolve());
        mountWithIntl(<MoteAktivitetForm onSubmit={mock} dirtyRef={dirtyRef} />);

        fillForm();
        await userEvent.selectOptions(screen.getByLabelText('Varighet (obligatorisk)'), '2 timer, 30 minutter');

        await act(async () => {
            fireEvent.click(screen.getByText('Lagre'));
        });

        const lastcall = mock.mock.lastCall![0];
        const { fraDato, tilDato, varighet }: { fraDato: Date; tilDato: Date; varighet: number } = lastcall;
        expect(differenceInMinutes(new Date(tilDato), new Date(fraDato))).toBe(varighet);

        expect(lastcall).toEqual(
            expect.objectContaining({
                adresse: 'Kontor',
                avtalt: false,
                beskrivelse: 'Møte med Nav',
                // dato: new Date('2023-09-20T22:00:00.000Z'),
                forberedelser: '',
                // fraDato: '2023-09-21T06:00:00.000Z',
                kanal: 'TELEFON',
                status: 'PLANLAGT',
                //  tilDato: '2023-09-21T08:30:00.000Z',
                tittel: 'Møte med Nav',
                varighet: 150,
            }),
        );
    });

    it('Skal ikke være disablede felter ved endring av fremtidig avtalt aktivitet', () => {
        const aktivitet = {
            ...enMoteAktivitet(),
            tittel: 'Dette er en test',
            opprettetDato: '2019-08-31T05:00:00.000Z',
            fraDato: addDays(new Date(), 1).toISOString(),
            tilDato: addMinutes(addDays(new Date(), 1), 60).toISOString(),
            adresse: 'Slottet',
            type: VeilarbAktivitetType.MOTE_TYPE as const,
            avtalt: true,
        };
        mountWithIntl(
            <MoteAktivitetForm onSubmit={() => Promise.resolve()} dirtyRef={dirtyRef} aktivitet={aktivitet} />,
        );

        expect(screen.queryByRole('heading', { name: 'Møtetidspunkt passert' })).not.toBeInTheDocument();
        expect(screen.getByLabelText('Tema for møtet (obligatorisk)')).not.toBeDisabled();
        expect(screen.getByLabelText('Dato (obligatorisk)')).not.toBeDisabled();
        expect(screen.getByLabelText('Klokkeslett (obligatorisk)')).not.toBeDisabled();
        expect(screen.getByLabelText('Varighet (obligatorisk)')).not.toBeDisabled();
        expect(screen.getByLabelText('Møteform (obligatorisk)')).not.toBeDisabled();
        expect(screen.getByLabelText('Møtested eller annen praktisk informasjon (obligatorisk)')).not.toBeDisabled();
        expect(screen.getByLabelText('Hensikt med møtet (obligatorisk)')).not.toBeDisabled();
        expect(screen.getByLabelText('Forberedelser til møtet (valgfri)')).not.toBeDisabled();
    });

    it.each([
        ['møtet har startet', AktivitetStatus.PLANLAGT, -30],
        ['møtet er fullført', AktivitetStatus.FULLFOERT, 60],
        ['møtet er avbrutt', AktivitetStatus.AVBRUTT, 60],
    ])('Skal bare tillate deltakerendringer når %s', async (_, status, minutterTilStart) => {
        const user = userEvent.setup();
        const onSubmit = vi.fn(() => Promise.resolve());
        const fraDato = addMinutes(new Date(), minutterTilStart);
        const aktivitet = enMoteAktivitet({
            status,
            fraDato: fraDato.toISOString(),
            tilDato: addMinutes(fraDato, 60).toISOString(),
        });
        mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} aktivitet={aktivitet} />);

        for (const label of [
            'Tema for møtet (obligatorisk)',
            'Dato (obligatorisk)',
            'Klokkeslett (obligatorisk)',
            'Varighet (obligatorisk)',
            'Møteform (obligatorisk)',
            'Møtested eller annen praktisk informasjon (obligatorisk)',
            'Hensikt med møtet (obligatorisk)',
            'Forberedelser til møtet (valgfri)',
        ]) {
            expect(screen.getByLabelText(label)).toBeDisabled();
            expect(screen.getByLabelText(label)).toHaveAttribute('disabled');
        }
        expect(screen.getByRole('combobox', { name: 'Veileder 1' })).not.toBeDisabled();
        expect(screen.getByRole('button', { name: 'Legg til deltaker' })).not.toBeDisabled();

        await user.clear(screen.getByRole('combobox', { name: 'Veileder 1' }));
        await user.type(screen.getByRole('combobox', { name: 'Veileder 1' }), 'Endret Veileder');
        expect(screen.getByRole('combobox', { name: 'Veileder 1' })).toHaveValue('Endret Veileder');
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(screen.queryByText('For å gå videre må du rette opp følgende:')).not.toBeInTheDocument();
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                tittel: aktivitet.tittel,
                kanal: aktivitet.kanal,
                beskrivelse: aktivitet.beskrivelse,
                forberedelser: aktivitet.forberedelser,
                adresse: aktivitet.adresse,
                fraDato: aktivitet.fraDato,
                tilDato: aktivitet.tilDato,
                status: aktivitet.status,
                avtalt: aktivitet.avtalt,
                motedeltakere: [
                    { navn: 'Test Bruker', roller: [MotedeltakerRolle.BRUKER] },
                    { navn: 'Endret Veileder', roller: [MotedeltakerRolle.VEILEDER] },
                ],
            }),
        );
    });

    it.each([
        ['Dato (obligatorisk)', format(addDays(new Date(), 1), 'dd.MM.yyyy')],
        ['Klokkeslett (obligatorisk)', '23:59'],
        ['Varighet (obligatorisk)', '90'],
        ['Tema for møtet (obligatorisk)', 'Endret tema'],
        ['Forberedelser til møtet (valgfri)', 'Endrede forberedelser'],
    ])('Skal avvise endringer i %s for et låst møte', async (label, value) => {
        const onSubmit = vi.fn(() => Promise.resolve());
        const fraDato = subYears(new Date(), 1);
        fraDato.setHours(12, 0, 0, 0);
        const aktivitet = enMoteAktivitet({
            fraDato: fraDato.toISOString(),
            tilDato: addMinutes(fraDato, 60).toISOString(),
        });
        mountWithIntl(<MoteAktivitetForm onSubmit={onSubmit} dirtyRef={dirtyRef} aktivitet={aktivitet} />);

        fireEvent.change(screen.getByLabelText(label), { target: { value } });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Lagre' }));
        });

        expect(onSubmit).not.toHaveBeenCalled();
        expect(
            screen.getByRole('link', {
                name: 'Dette feltet kan ikke endres etter møtestart eller når møtet er fullført eller avbrutt.',
            }),
        ).toBeInTheDocument();
    });
});
