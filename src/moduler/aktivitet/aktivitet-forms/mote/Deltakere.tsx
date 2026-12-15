import { PlusIcon, TrashIcon } from '@navikt/aksel-icons';
import { BodyShort, Button, Fieldset, HGrid, ReadMore, TextField, VStack } from '@navikt/ds-react';
import React, { useRef, useState } from 'react';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';

import { MotedeltakerRolle, motedeltakerRoller } from '../../../../datatypes/internAktivitetTypes';
import type { MoteAktivitetFormValuesInner } from './MoteAktivitetForm';
import { useErVeileder } from '../../../../Provider';
import { UNSAFE_Combobox as Combobox } from '@navikt/ds-react';

interface Props {
    brukerNavn?: string;
}

const Deltakere = ({ brukerNavn }: Props) => {
    const erVeileder = useErVeileder();
    const {
        control,
        register,
        watch,
        setFocus,
        formState: { errors },
    } = useFormContext<MoteAktivitetFormValuesInner>();
    const { fields, append, remove } = useFieldArray({ control, name: 'deltakere' });
    const leggTilRef = useRef<HTMLButtonElement>(null);
    const [status, setStatus] = useState('');
    const deltakere = watch('deltakere');

    return (
        <Fieldset legend="Deltakere">
            <VStack gap="space-16">
                <HGrid columns={{ xs: 1, sm: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 0.2fr)' }} gap="space-16">
                    <TextField
                        size="small"
                        label={<BodyShort as="span">Bruker</BodyShort>}
                        value={erVeileder ? (brukerNavn ?? 'Bruker') : 'Du'}
                        error={errors.root?.brukerNavn?.message}
                        readOnly
                    />
                </HGrid>
                {fields.map((field, index) => {
                    const navnId = `deltaker-navn-${field.id}`;
                    const rolleId = `deltakere.${index}.roller`;
                    const erTolk = deltakere[index]?.roller.includes(MotedeltakerRolle.TOLK);
                    return (
                        <HGrid
                            key={field.id}
                            role="group"
                            aria-label={`Deltaker ${index + 1}`}
                            columns={{ xs: 1, sm: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 0.2fr)' }}
                            gap="space-16"
                        >
                            <div>
                                <TextField
                                    id={navnId}
                                    size="small"
                                    label={<BodyShort as="span">Deltakers navn</BodyShort>}
                                    description={
                                        <BodyShort as="span" size="small">
                                            Fornavn Etternavn
                                        </BodyShort>
                                    }
                                    {...register(`deltakere.${index}.navn`)}
                                    error={errors.deltakere?.[index]?.navn?.message}
                                    aria-describedby={erTolk ? `${navnId}-info` : undefined}
                                />
                            </div>
                            <Controller
                                control={control}
                                name={`deltakere.${index}.roller`}
                                render={({ field: rolleField, fieldState }) => (
                                    <VStack gap="space-8">
                                        <Combobox
                                            id={rolleId}
                                            error={fieldState.error?.message}
                                            size="small"
                                            label={<BodyShort as="span">Deltakers rolle</BodyShort>}
                                            isMultiSelect
                                            description={
                                                <BodyShort as="span" size="small">
                                                    Velg en eller flere
                                                </BodyShort>
                                            }
                                            options={motedeltakerRoller}
                                            selectedOptions={motedeltakerRoller.filter((option) =>
                                                rolleField.value.includes(option.value),
                                            )}
                                            onToggleSelected={(value, isSelected) => {
                                                const rolle = motedeltakerRoller.find(
                                                    (option) => option.value === value,
                                                )?.value;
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
                                    </VStack>
                                )}
                            />
                            <Button
                                type="button"
                                variant="tertiary"
                                size="small"
                                data-color="danger"
                                icon={<TrashIcon aria-hidden />}
                                aria-label={`Fjern deltaker ${index + 1}`}
                                className="sm:mt-8"
                                onClick={() => {
                                    if (fields.length === 1) {
                                        leggTilRef.current?.focus();
                                    } else {
                                        setFocus(`deltakere.${index === 0 ? 1 : index - 1}.navn`);
                                    }
                                    remove(index);
                                    setStatus(`Deltaker ${index + 1} fjernet`);
                                }}
                            />
                        </HGrid>
                    );
                })}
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
                        Legg til flere deltakere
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
