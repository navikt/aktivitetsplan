import { Button, Fieldset, HGrid, TextField, VStack } from '@navikt/ds-react';
import React, { useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import type { MoteAktivitetFormValuesInner } from './MoteAktivitetForm';

const Veiledere = () => {
    const {
        control,
        register,
        setFocus,
        formState: { errors },
    } = useFormContext<MoteAktivitetFormValuesInner>();
    const { fields, append, remove } = useFieldArray({ control, name: 'veiledere' });
    const [status, setStatus] = useState('');

    return (
        <Fieldset legend="Veiledere">
            <VStack gap="space-16">
                {fields.map((field, index) => (
                    <HGrid key={field.id} columns={{ xs: 1, sm: 'minmax(0, 1fr) auto' }} align="end" gap="space-8">
                        <TextField
                            id={`veileder-navn-${field.id}`}
                            size="small"
                            label={index === 0 ? 'Veileder' : `Veileder ${index + 1}`}
                            {...register(`veiledere.${index}.navn`)}
                            error={errors.veiledere?.[index]?.navn?.message}
                        />
                        {fields.length > 1 && (
                            <div>
                                <Button
                                    type="button"
                                    variant="tertiary"
                                    size="small"
                                    aria-label={`Fjern veileder ${index + 1}`}
                                    onClick={() => {
                                        const fokusIndex = index === 0 ? 1 : index - 1;
                                        setFocus(`veiledere.${fokusIndex}.navn`);
                                        remove(index);
                                        setStatus(`Veileder ${index + 1} fjernet`);
                                    }}
                                >
                                    Fjern
                                </Button>
                            </div>
                        )}
                    </HGrid>
                ))}
                <div>
                    <Button
                        type="button"
                        size="small"
                        variant="secondary"
                        onClick={() => {
                            append({ navn: '' }, { focusName: `veiledere.${fields.length}.navn` });
                            setStatus(`Veileder ${fields.length + 1} lagt til`);
                        }}
                    >
                        Legg til veileder
                    </Button>
                </div>
                <div className="sr-only" role="status">
                    {status}
                </div>
            </VStack>
        </Fieldset>
    );
};

export default Veiledere;
