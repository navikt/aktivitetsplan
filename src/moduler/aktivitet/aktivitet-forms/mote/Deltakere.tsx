import { PlusIcon, TrashIcon } from '@navikt/aksel-icons';
import { BodyShort, Button, Fieldset, HGrid, ReadMore, TextField, VStack } from '@navikt/ds-react';
import React, { useRef, useState } from 'react';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';

import {
    MotedeltakerRolle,
    motedeltakerRoller,
    motedeltakerRolleTekst,
} from '../../../../datatypes/internAktivitetTypes';
import type { MoteAktivitetFormValuesInner } from './MoteAktivitetForm';
import { useErVeileder } from '../../../../Provider';
import { UNSAFE_Combobox as Combobox } from '@navikt/ds-react';

interface Props {
    brukerNavn?: string;
}

const deltakerKolonner = { xs: 1, sm: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 0.2fr)' } as const;
const veilederRoller = [
    { label: motedeltakerRolleTekst[MotedeltakerRolle.VEILEDER], value: MotedeltakerRolle.VEILEDER },
    ...motedeltakerRoller,
];

const Feltetikett = ({ children }: { children: string }) => <BodyShort as="span">{children}</BodyShort>;

const Deltakere = ({ brukerNavn }: Props) => {
    const erInnloggetVeileder = useErVeileder();
    const {
        control,
        register,
        setFocus,
        formState: { errors },
    } = useFormContext<MoteAktivitetFormValuesInner>();
    const { fields, append, remove } = useFieldArray({ control, name: 'deltakere' });
    const veiledere = useFieldArray({ control, name: 'veiledere' });
    const leggTilRef = useRef<HTMLButtonElement>(null);
    const [status, setStatus] = useState('');

    const visRad = (gruppe: 'veiledere' | 'deltakere', id: string, index: number, fjern?: () => void) => {
        const erVeileder = gruppe === 'veiledere';
        const rollevalg = erVeileder ? veilederRoller : motedeltakerRoller;
        const radnavn = erVeileder ? `Veileder ${index + 1}` : `Deltaker ${index + 1}`;
        const rolleId = `${gruppe}.${index}.roller` as const;
        return (
            <HGrid key={id} role="group" aria-label={radnavn} columns={deltakerKolonner} gap="space-16">
                <TextField
                    id={`deltaker-navn-${id}`}
                    size="small"
                    label={<Feltetikett>{erVeileder ? radnavn : 'Deltakers navn'}</Feltetikett>}
                    {...register(`${gruppe}.${index}.navn`)}
                    error={errors[gruppe]?.[index]?.navn?.message}
                />
                <Controller
                    control={control}
                    name={rolleId}
                    render={({ field: rolleField, fieldState }) => (
                        <Combobox
                            id={rolleId}
                            error={fieldState.error?.message}
                            size="small"
                            label={<Feltetikett>{erVeileder ? 'Veilederens roller' : 'Deltakers roller'}</Feltetikett>}
                            isMultiSelect
                            description={
                                erVeileder && index === 0 ? 'Rollen Veileder beholdes ved lagring.' : undefined
                            }
                            options={rollevalg}
                            selectedOptions={rollevalg.filter((option) => rolleField.value.includes(option.value))}
                            onToggleSelected={(value, isSelected) => {
                                const rolle = rollevalg.find((option) => option.value === value)?.value;
                                if (!rolle) return;
                                rolleField.onChange(
                                    isSelected
                                        ? [...rolleField.value, rolle]
                                        : rolleField.value.filter((r) => r !== rolle),
                                );
                            }}
                            onBlur={rolleField.onBlur}
                            ref={rolleField.ref}
                        />
                    )}
                />
                {fjern && (
                    <Button
                        type="button"
                        variant="tertiary"
                        size="small"
                        data-color="danger"
                        icon={<TrashIcon aria-hidden />}
                        aria-label={`Fjern ${radnavn.toLowerCase()}`}
                        className="self-start justify-self-end sm:mt-6 sm:justify-self-start"
                        onClick={() => {
                            fjern();
                            setStatus(`${radnavn} fjernet`);
                        }}
                    />
                )}
            </HGrid>
        );
    };

    return (
        <Fieldset legend="Deltakere">
            <VStack gap="space-16">
                <HGrid columns={deltakerKolonner} gap="space-16">
                    <TextField
                        size="small"
                        label={<Feltetikett>Bruker</Feltetikett>}
                        value={erInnloggetVeileder ? (brukerNavn ?? 'Bruker') : 'Du'}
                        error={errors.root?.brukerNavn?.message}
                        readOnly
                    />
                </HGrid>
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
                              },
                    ),
                )}
                <div>
                    <Button
                        type="button"
                        size="small"
                        variant="secondary"
                        icon={<PlusIcon aria-hidden />}
                        onClick={() => {
                            const index = veiledere.fields.length;
                            veiledere.append(
                                { navn: '', roller: [MotedeltakerRolle.VEILEDER] },
                                { focusName: `veiledere.${index}.navn` },
                            );
                            setStatus(`Veileder ${index + 1} lagt til`);
                        }}
                    >
                        Legg til flere veiledere
                    </Button>
                </div>
                {fields.map(({ id }, index) =>
                    visRad('deltakere', id, index, () => {
                        if (fields.length === 1) {
                            leggTilRef.current?.focus();
                        } else {
                            setFocus(`deltakere.${index === 0 ? 1 : index - 1}.navn`);
                        }
                        remove(index);
                    }),
                )}
                <div>
                    <Button
                        ref={leggTilRef}
                        type="button"
                        size="small"
                        variant="secondary"
                        icon={<PlusIcon aria-hidden />}
                        onClick={() => {
                            append({ navn: '', roller: [] }, { focusName: `deltakere.${fields.length}.navn` });
                            setStatus(`Deltaker ${fields.length + 1} lagt til`);
                        }}
                    >
                        Legg til annen deltaker
                    </Button>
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
