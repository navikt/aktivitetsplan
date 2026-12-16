import { PlusIcon, TrashIcon } from '@navikt/aksel-icons';
import { BodyShort, Button, Fieldset, HStack, ReadMore, Table, TextField, VStack } from '@navikt/ds-react';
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

const veilederRoller = [
    { label: motedeltakerRolleTekst[MotedeltakerRolle.VEILEDER], value: MotedeltakerRolle.VEILEDER },
    ...motedeltakerRoller,
];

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
            <Table.Row key={id} aria-label={radnavn} className="align-top">
                <Table.DataCell>
                    <TextField
                        id={`deltaker-navn-${id}`}
                        size="small"
                        label={erVeileder ? radnavn : 'Deltakers navn'}
                        hideLabel
                        {...register(`${gruppe}.${index}.navn`)}
                        error={errors[gruppe]?.[index]?.navn?.message}
                    />
                </Table.DataCell>
                <Table.DataCell>
                    <Controller
                        control={control}
                        name={rolleId}
                        render={({ field: rolleField, fieldState }) => (
                            <Combobox
                                className="[&_li:has(>.motedeltaker-rolleinput)]:[flex:1_1_3ch] [&_li:has(>.motedeltaker-rolleinput)]:[min-width:0]"
                                inputClassName="motedeltaker-rolleinput [min-width:0]"
                                id={rolleId}
                                error={fieldState.error?.message}
                                size="small"
                                label={erVeileder ? 'Veilederens roller' : 'Deltakers roller'}
                                hideLabel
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
                </Table.DataCell>
                <Table.DataCell className="text-right">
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
                            <Table.HeaderCell scope="col">Roller</Table.HeaderCell>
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
                            <Table.DataCell>
                                <BodyShort size="small">Bruker</BodyShort>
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
                                      },
                            ),
                        )}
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
                    </Table.Body>
                </Table>
                <HStack gap="space-8">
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
                        Legg til intern deltaker
                    </Button>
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
                        Legg til ekstern deltaker
                    </Button>
                </HStack>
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
