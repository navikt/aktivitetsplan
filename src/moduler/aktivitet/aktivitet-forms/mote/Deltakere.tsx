import { PlusIcon, TrashIcon } from '@navikt/aksel-icons';
import {
    ActionMenu,
    Button,
    Chips,
    ErrorMessage,
    Fieldset,
    LocalAlert,
    ReadMore,
    Table,
    Tag,
    TextField,
    UNSAFE_Combobox,
    VStack
} from '@navikt/ds-react';
import React, { type ReactElement, useEffect, useRef, useState } from 'react';
import { Controller, useFieldArray, useFormContext, useWatch } from 'react-hook-form';

import {
    MotedeltakerRolle,
    motedeltakerRoller,
    motedeltakerRollerMedVeileder,
    motedeltakerRolleTekst
} from '../../../../datatypes/internAktivitetTypes';
import type { MoteAktivitetFormValuesInner } from './MoteAktivitetForm';
import { useErVeileder } from '../../../../Provider';
import { useFnrOgEnhetContext } from '../../../../Provider';
import { fetchEnhetsveiledere } from '../../../../api/veilederAPI';
import type { VeilederInfo } from '../../../../datatypes/types';

interface Props {
    brukerNavn?: string;
}

const rolleChip = 'min-h-[var(--ax-space-32)] items-center';
const rolleKolonneInnrykk = 'ps-[var(--ax-space-16)]';

const FastRolleChip = ({ rolle }: { rolle: MotedeltakerRolle.BRUKER | MotedeltakerRolle.VEILEDER }) => (
    <Tag
        variant="moderate"
        data-color="neutral"
        size="small"
        className="flex rounded-full px-(--ax-space-8) [font:inherit] tracking-[inherit]"
    >
        {motedeltakerRolleTekst[rolle]}
    </Tag>
);

const RolleMeny = ({
                       knapp,
                       roller,
                       velgRolle
                   }: {
    knapp: ReactElement;
    roller: readonly { label: string; value: MotedeltakerRolle }[];
    velgRolle: (rolle: MotedeltakerRolle) => void;
}) => (
    <ActionMenu>
        <ActionMenu.Trigger>{knapp}</ActionMenu.Trigger>
        <ActionMenu.Content>
            <ActionMenu.Group label="Velg rolle">
                {roller.map(({ label, value }) => (
                    <ActionMenu.Item key={value} onSelect={() => velgRolle(value)}>
                        {label}
                    </ActionMenu.Item>
                ))}
            </ActionMenu.Group>
        </ActionMenu.Content>
    </ActionMenu>
);

const comboboxInputListeners = new WeakMap<HTMLInputElement, (event: Event) => void>();

const Deltakere = ({ brukerNavn }: Props) => {
    const erInnloggetVeileder = useErVeileder();
    const { aktivEnhet } = useFnrOgEnhetContext();
    const {
        control,
        register,
        setFocus,
        formState: { errors }
    } = useFormContext<MoteAktivitetFormValuesInner>();
    const { fields, append, remove } = useFieldArray({ control, name: 'deltakere' });
    const deltakere = useWatch({ control, name: 'deltakere' });
    const veiledere = useFieldArray({ control, name: 'veiledere' });
    const leggTilRef = useRef<HTMLButtonElement>(null);
    const [status, setStatus] = useState('');
    const medisinskBehandlerIndex =
        deltakere?.findIndex((deltaker) => deltaker.roller?.includes(MotedeltakerRolle.MEDISINSK_BEHANDLER)) ?? -1;
    const [veilederListe, setVeilederListe] = useState<VeilederInfo[]>([]);

    useEffect(() => {
        if (!aktivEnhet) {
            setVeilederListe([]);
            return;
        }

        fetchEnhetsveiledere(aktivEnhet)
            .then(setVeilederListe)
            .catch(() => setVeilederListe([]));
    }, [aktivEnhet]);

    const leggTilDeltaker = (rolle: MotedeltakerRolle) => {
        const erVeileder = rolle === MotedeltakerRolle.VEILEDER;
        const index = erVeileder ? veiledere.fields.length : fields.length;
        const gruppe = erVeileder ? 'veiledere' : 'deltakere';
        const nyDeltaker = { navn: '', roller: [rolle] };
        const fokus = { focusName: `${gruppe}.${index}.navn` };
        // Aksel flytter fokus tilbake til menyknappen ved lukking. Legg til raden etterpå.
        setTimeout(() => {
            if (erVeileder) {
                veiledere.append(nyDeltaker, fokus);
            } else {
                append(nyDeltaker, fokus);
            }
            setStatus(
                `${erVeileder ? 'Veileder' : 'Deltaker'} ${index + 1} lagt til som ${motedeltakerRolleTekst[rolle]}`
            );
        }, 0);
    };

    const visRad = (
        gruppe: 'veiledere' | 'deltakere',
        id: string,
        index: number,
        fjern?: () => void,
        visMedisinskBehandlerVarsel = false
    ) => {
        const erVeileder = gruppe === 'veiledere';
        const radnavn = erVeileder ? `Veileder ${index + 1}` : `Deltaker ${index + 1}`;
        const rolleId = `${gruppe}.${index}.roller` as const;
        const navnId = `${gruppe}.${index}.navn` as const;
        return (
            <Table.Row key={id} aria-label={radnavn} className="align-top">
                <Table.DataCell colSpan={3} className="align-top">
                    <div className="grid grid-cols-[40%_minmax(0,1fr)_3rem] gap-x-4">
                        {erVeileder ? (
                            <Controller
                                control={control}
                                name={navnId}
                                render={({ field, fieldState }) => (
                                    <UNSAFE_Combobox
                                        ref={(element) => {
                                            field.ref(element);
                                            if (!element) return;
                                            const gammelListener = comboboxInputListeners.get(element);
                                            if (gammelListener) element.removeEventListener('input', gammelListener);
                                            const listener = (event: Event) => {
                                                field.onChange({ target: { name: navnId, value: (event.currentTarget as HTMLInputElement).value } });
                                            };
                                            comboboxInputListeners.set(element, listener);
                                            element.addEventListener('input', listener);
                                        }}
                                        id={`deltaker-navn-${id}`}
                                        name={navnId}
                                        size="small"
                                        label={radnavn}
                                        hideLabel
                                        placeholder="Søk på navn eller Nav-ident"
                                        options={veilederListe.map((veileder) => ({
                                            label: `${veileder.navn} (${veileder.ident})`,
                                            value: veileder.ident,
                                        }))}
                                        value={field.value}
                                        onChange={(verdi) => field.onChange({ target: { name: navnId, value: verdi } })}
                                        onBlur={(event) => {
                                            const input = event.currentTarget.querySelector('input');
                                            const verdi = input?.value ?? field.value;
                                            field.onChange({ target: { name: navnId, value: verdi } });
                                            field.onBlur();
                                        }}
                                        onToggleSelected={(ident, isSelected) => {
                                            field.onChange({ target: { name: navnId, value: isSelected ? (veilederListe.find((veileder) => veileder.ident === ident)?.navn ?? '') : '' } });
                                        }}
                                        error={fieldState.error?.message}
                                    />
                                )}
                            />
                        ) : (
                            <TextField
                                id={`deltaker-navn-${id}`}
                                size="small"
                                label="Deltakers navn"
                                hideLabel
                                {...register(navnId)}
                                error={errors[gruppe]?.[index]?.navn?.message}
                            />
                        )}
                        <div className={rolleKolonneInnrykk}>
                            <Controller
                                control={control}
                                name={rolleId}
                                render={({ field: rolleField, fieldState }) => {
                                    const valgteRoller = motedeltakerRoller.filter(({ value }) =>
                                        rolleField.value.includes(value)
                                    );
                                    const ledigeRoller = motedeltakerRoller.filter(
                                        ({ value }) => !rolleField.value.includes(value)
                                    );
                                    const feil = fieldState.error?.message;

                                    return (
                                        <>
                                            <Chips
                                                size="small"
                                                className={rolleChip}
                                                aria-label={`Roller for ${radnavn.toLowerCase()}`}
                                            >
                                                {erVeileder ? <FastRolleChip rolle={MotedeltakerRolle.VEILEDER} /> : []}
                                                {valgteRoller.map(({ label, value }) => (
                                                    <Chips.Removable
                                                        key={value}
                                                        onClick={() => {
                                                            rolleField.onChange(
                                                                rolleField.value.filter((rolle) => rolle !== value)
                                                            );
                                                            setFocus(
                                                                ledigeRoller.length ? rolleId : `${gruppe}.${index}.navn`
                                                            );
                                                            setStatus(`${label} fjernet fra ${radnavn.toLowerCase()}`);
                                                        }}
                                                    >
                                                        {label}
                                                    </Chips.Removable>
                                                ))}
                                                <RolleMeny
                                                    roller={ledigeRoller}
                                                    velgRolle={(rolle) => {
                                                        rolleField.onChange([...rolleField.value, rolle]);
                                                        if (ledigeRoller.length === 1)
                                                            setFocus(`${gruppe}.${index}.navn`);
                                                        setStatus(
                                                            `${motedeltakerRolleTekst[rolle]} lagt til for ${radnavn.toLowerCase()}`
                                                        );
                                                    }}
                                                    knapp={
                                                        <Button
                                                            id={rolleId}
                                                            ref={rolleField.ref}
                                                            onBlur={rolleField.onBlur}
                                                            type="button"
                                                            variant="tertiary"
                                                            size="small"
                                                            disabled={ledigeRoller.length === 0}
                                                            icon={<PlusIcon aria-hidden />}
                                                            aria-label={`Legg til rolle for ${radnavn.toLowerCase()}`}
                                                            aria-describedby={feil ? `${rolleId}-feil` : undefined}
                                                        />
                                                    }
                                                />
                                            </Chips>
                                            {feil && (
                                                <ErrorMessage id={`${rolleId}-feil`} size="small">
                                                    {feil}
                                                </ErrorMessage>
                                            )}
                                        </>
                                    );
                                }}
                            />
                        </div>
                        <div className="text-right">
                            {fjern && (
                                <Button
                                    type="button"
                                    variant="tertiary"
                                    size="small"
                                    data-color="danger"
                                    icon={<TrashIcon aria-hidden />}
                                    aria-label={`Fjern ${radnavn.toLowerCase()}`}
                                    onClick={() => {
                                        fjern();
                                        setStatus(`${radnavn} fjernet`);
                                    }}
                                />
                            )}
                        </div>
                        {visMedisinskBehandlerVarsel && (
                            <div className="col-span-3 mt-4">
                                <LocalAlert status="warning" size="small">
                                    <LocalAlert.Header>
                                        <LocalAlert.Title>Før du gjennomfører møtet</LocalAlert.Title>
                                    </LocalAlert.Header>
                                    <LocalAlert.Content>
                                        Kontroller at Nav har rettslig grunnlag for å involvere medisinsk behandler i
                                        oppfølgingen. Dersom brukeren ikke mottar en ytelse etter folketrygdloven, må du
                                        avklare grunnlaget før møtet avtales eller gjennomføres.
                                    </LocalAlert.Content>
                                </LocalAlert>
                            </div>
                        )}
                    </div>
                </Table.DataCell>
            </Table.Row>
        );
    };

    return (
        <Fieldset legend="Deltakere">
            <VStack gap="space-16">
                <Table size="medium" zebraStripes aria-label="Deltakere" className="table-fixed">
                    <Table.Header>
                        <Table.Row>
                            <Table.HeaderCell scope="col" className="w-[40%]">
                                Navn
                            </Table.HeaderCell>
                            <Table.HeaderCell scope="col" className={rolleKolonneInnrykk}>
                                Roller
                            </Table.HeaderCell>
                            <Table.HeaderCell scope="col" className="w-12">
                                <span className="sr-only">Handlinger</span>
                            </Table.HeaderCell>
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        <Table.Row className="align-top">
                            <Table.DataCell>
                                <TextField
                                    size="small"
                                    label="Bruker"
                                    hideLabel
                                    value={erInnloggetVeileder ? (brukerNavn ?? 'Bruker') : 'Du'}
                                    error={errors.root?.brukerNavn?.message}
                                    readOnly
                                />
                            </Table.DataCell>
                            <Table.DataCell className={`align-top ${rolleKolonneInnrykk}`}>
                                <Chips size="small" className={rolleChip} aria-label="Roller for bruker">
                                    <FastRolleChip rolle={MotedeltakerRolle.BRUKER} />
                                </Chips>
                            </Table.DataCell>
                            <Table.DataCell />
                        </Table.Row>
                        {veiledere.fields.map(({ id }, index) =>
                            visRad(
                                'veiledere',
                                id,
                                index,
                                index === 0
                                    ? undefined
                                    : () => {
                                        setFocus(`veiledere.${index - 1}.navn`);
                                        veiledere.remove(index);
                                    }
                            )
                        )}
                        {fields.map(({ id }, index) =>
                            visRad('deltakere', id, index, () => {
                                    if (fields.length === 1) {
                                        leggTilRef.current?.focus();
                                    } else {
                                        setFocus(`deltakere.${index === 0 ? 1 : index - 1}.navn`);
                                    }
                                    remove(index);
                                },
                                index === medisinskBehandlerIndex
                            )
                        )}
                    </Table.Body>
                </Table>
                <div>
                    <RolleMeny
                        roller={motedeltakerRollerMedVeileder}
                        velgRolle={leggTilDeltaker}
                        knapp={
                            <Button
                                ref={leggTilRef}
                                type="button"
                                size="small"
                                variant="secondary"
                                icon={<PlusIcon aria-hidden />}
                            >
                                Legg til deltaker
                            </Button>
                        }
                    />
                </div>
                <ReadMore header="Om tolk som deltaker" size="small">
                    Du kan trygt legge til tolk. Navnet på tolk vises ikke for andre enn Nav.
                </ReadMore>
                <div className="sr-only" role="status">
                    {status}
                </div>
            </VStack>
        </Fieldset>
    );
};

export default Deltakere;
