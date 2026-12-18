import { BodyShort, Label, Radio, RadioGroup, Textarea } from '@navikt/ds-react';
import React from 'react';

import { ForhaandsorienteringType } from '../../../../../datatypes/forhaandsorienteringTypes';
import { AVTALT_TEKST, AVTALT_TEKST_119 } from '../utilsForhaandsorientering';
import VarslingInfo from '../VarslingInfo';
import { ForhaandsorienteringDialogFormValues } from './AvtaltForm';
import { useFormContext } from 'react-hook-form';

const ForhaandsorienteringsMelding = () => {
    const {
        setValue,
        getValues,
        register,
        watch,
        formState: { errors, isSubmitting, defaultValues },
    } = useFormContext<ForhaandsorienteringDialogFormValues>();
    const forhaandsorienteringType = watch('forhaandsorienteringType');

    const onChangeForhaandsorientering = (forhaandsorienteringType: ForhaandsorienteringType) => {
        if (!forhaandsorienteringType) return;
        setValue('forhaandsorienteringType', forhaandsorienteringType);
        if (forhaandsorienteringType == ForhaandsorienteringType.SEND_PARAGRAF_11_9 && getValues('avtaltText119') === undefined) {
            setValue('avtaltText119', AVTALT_TEKST_119);
        }
    };

    return (
        <>
            <RadioGroup
                onChange={onChangeForhaandsorientering}
                defaultValue={defaultValues?.forhaandsorienteringType}
                legend="Velg type forhåndsorientering"
                disabled={isSubmitting}
                className="mt-4"
            >
                <Radio value={ForhaandsorienteringType.SEND_STANDARD}>Forhåndsorientering (standard melding)</Radio>
                <Radio value={ForhaandsorienteringType.SEND_PARAGRAF_11_9}>Forhåndsorientering for §11-9 (AAP)</Radio>
                <Radio value={ForhaandsorienteringType.IKKE_SEND}>Ingen forhåndsorientering</Radio>
            </RadioGroup>
            {forhaandsorienteringType === ForhaandsorienteringType.SEND_STANDARD ? (
                <>
                    <Label>Teksten som blir lagt til aktiviteten</Label>
                    <BodyShort className="blokk-xs">{AVTALT_TEKST}</BodyShort>
                    <VarslingInfo />
                </>
            ) : null}
            {forhaandsorienteringType === ForhaandsorienteringType.SEND_PARAGRAF_11_9 ? (
                <>
                    <Textarea
                        label="Teksten som blir lagt til aktiviteten"
                        maxLength={500}
                        {...register('avtaltText119')}
                        error={(errors as any).avtaltText119 && (errors as any).avtaltText119.message}
                    />
                    <VarslingInfo />
                </>
            ) : null}
        </>
    );
};

export default ForhaandsorienteringsMelding;
