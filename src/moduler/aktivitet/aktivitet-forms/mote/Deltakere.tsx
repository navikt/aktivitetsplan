import { PlusIcon, TrashIcon } from '@navikt/aksel-icons';
import {
    BodyShort,
    Button,
    Fieldset,
    HGrid,
    ReadMore,
    TextField,
    VStack,
    UNSAFE_Combobox as Combobox,
} from '@navikt/ds-react';
import React, { useEffect, useState } from 'react';
import { Controller, useFieldArray, useFormContext } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { MotedeltakerRolle, motedeltakerRoller } from '../../../../datatypes/internAktivitetTypes';
import type { MoteAktivitetFormValuesInner } from './MoteAktivitetForm';
import { useErVeileder, useFnrOgEnhetContext } from '../../../../Provider';
import { fetchVeiledereForEnhet } from '../../../../api/veilederAPI';
import { selectVeilederNavn } from '../../../veileder/veileder-selector';

interface Props {
    brukerNavn?: string;
    erMotedeltakereEnabled: boolean;
}

const gridColumns = { xs: 1, sm: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 0.2fr)' } as const;

const deltakerRoller = motedeltakerRoller.filter((rolle) => rolle.value !== MotedeltakerRolle.VEILEDER);

const useVeilederNavnPaaEnhet = (enabled: boolean): string[] => {
    const erVeileder = useErVeileder();
    const { aktivEnhet } = useFnrOgEnhetContext();
    const [navn, setNavn] = useState<string[]>([]);

    useEffect(() => {
        if (!enabled || !erVeileder || !aktivEnhet) return;
        let avbrutt = false;
        fetchVeiledereForEnhet(aktivEnhet)
            .then((response) => {
                if (avbrutt) return;
                setNavn(response.veilederListe.map((veileder) => `${veileder.fornavn} ${veileder.etternavn}`.trim()));
            })
            .catch(() => {
                if (!avbrutt) setNavn([]);
            });
        return () => {
            avbrutt = true;
        };
    }, [enabled, erVeileder, aktivEnhet]);

    return navn;
};

const Deltakere = ({ brukerNavn, erMotedeltakereEnabled }: Props) => {
    const erVeileder = useErVeileder();
    const innloggetVeilederNavn = useSelector(selectVeilederNavn);
    const veilederNavnPaaEnhet = useVeilederNavnPaaEnhet(erMotedeltakereEnabled);
    const {
        control,
        register,
        watch,
        setFocus,
        formState: { errors },
    } = useFormContext<MoteAktivitetFormValuesInner>();
    const {
        fields: veilederFields,
        append: appendVeileder,
        remove: removeVeileder,
    } = useFieldArray({ control, name: 'veiledere' });
    const { fields, append, remove } = useFieldArray({ control, name: 'deltakere' });
    const [status, setStatus] = useState('');
    const veiledere = watch('veiledere') ?? [];
    const deltakere = watch('deltakere') ?? [];

    if (!erMotedeltakereEnabled) return undefined;

    const veilederOptions = (index: number): string[] => {
        const valgtAvAndre = veiledere
            .filter((_, i) => i !== index)
            .map((veileder) => veileder.navn)
            .filter(Boolean);
        const alle = [innloggetVeilederNavn, veiledere[index]?.navn, ...veilederNavnPaaEnhet].filter(
            (navn): navn is string => !!navn,
        );
        return Array.from(new Set(alle)).filter((navn) => !valgtAvAndre.includes(navn));
    };

    return (
        <Fieldset legend="Deltakere">
            <VStack gap="space-16">
                <HGrid columns={gridColumns} gap="space-16">
                    <TextField
                        size="small"
                        label={<BodyShort as="span">Bruker</BodyShort>}
                        value={erVeileder ? (brukerNavn ?? 'Bruker') : 'Du'}
                        error={errors.root?.brukerNavn?.message}
                        readOnly
                    />
                </HGrid>
                {veilederFields.map((field, index) => {
                    const label = `Veileder ${index + 1}`;
                    return (
                        <HGrid key={field.id} role="group" aria-label={label} columns={gridColumns} gap="space-16">
                            <Controller
                                control={control}
                                name={`veiledere.${index}.navn`}
                                render={({ field: navnField, fieldState }) => (
                                    <Combobox
                                        id={`veiledere.${index}.navn`}
                                        size="small"
                                        label={<BodyShort as="span">{label}</BodyShort>}
                                        error={fieldState.error?.message}
                                        options={veilederOptions(index)}
                                        selectedOptions={navnField.value ? [navnField.value] : []}
                                        onToggleSelected={(value, isSelected) =>
                                            navnField.onChange(isSelected ? value : '')
                                        }
                                        onBlur={navnField.onBlur}
                                        ref={navnField.ref}
                                    />
                                )}
                            />
                            {index > 0 && (
                                <>
                                    <span aria-hidden className="hidden sm:block" />
                                    <Button
                                        type="button"
                                        variant="tertiary"
                                        size="small"
                                        data-color="danger"
                                        icon={<TrashIcon aria-hidden />}
                                        aria-label={`Fjern veileder ${index + 1}`}
                                        className="sm:mt-8"
                                        onClick={() => {
                                            removeVeileder(index);
                                            setFocus(`veiledere.${index - 1}.navn`);
                                            setStatus(`Veileder ${index + 1} fjernet`);
                                        }}
                                    />
                                </>
                            )}
                        </HGrid>
                    );
                })}
                <div>
                    <Button
                        type="button"
                        size="small"
                        variant="secondary"
                        icon={<PlusIcon aria-hidden />}
                        onClick={() => {
                            appendVeileder(
                                { navn: '', roller: [MotedeltakerRolle.VEILEDER] },
                                { focusName: `veiledere.${veilederFields.length}.navn` },
                            );
                            setStatus(`Veileder ${veilederFields.length + 1} lagt til`);
                        }}
                    >
                        Legg til veileder
                    </Button>
                </div>
                {fields.map((field, index) => {
                    const navnId = `deltaker-navn-${field.id}`;
                    const rolleId = `deltakere.${index}.roller`;
                    const erTolk = deltakere[index]?.roller.includes(MotedeltakerRolle.TOLK);
                    return (
                        <HGrid
                            key={field.id}
                            role="group"
                            aria-label={`Deltaker ${index + 1}`}
                            columns={gridColumns}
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
                                            options={deltakerRoller}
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
                                    remove(index);
                                    setFocus(
                                        index > 0
                                            ? `deltakere.${index - 1}.navn`
                                            : `veiledere.${veilederFields.length - 1}.navn`,
                                    );
                                    setStatus(`Deltaker ${index + 1} fjernet`);
                                }}
                            />
                        </HGrid>
                    );
                })}
                <div>
                    <Button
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

