import React from 'react';
import { shallowEqual, useSelector } from 'react-redux';
import { selectViserAktivPeriode } from '../oppfolging-status/oppfolging-selector';

interface MalTextProps {
    mal?: string;
    disabled: boolean;
    className?: string;
}

function MalText(props: MalTextProps) {
    const viserInnevaerendePeriode = useSelector(selectViserAktivPeriode, shallowEqual);

    if (props.disabled) {
        const knappTekst = viserInnevaerendePeriode ? 'Rediger' : 'Se tidligere mål';
        return <span className={props.className}>Trykk på "{knappTekst}" for å se dine tidligere mål</span>;
    }
    if (!props.mal) {
        return (
            <span className={props.className}>
                Du har ikke skrevet hva målet ditt er. Beskriv målet ditt, gjerne både kortsiktige og langsiktige mål og hva
                slags arbeidsoppgaver du ønsker deg.
            </span>
        );
    }

    return <span className={`${props.className ?? ''} whitespace-pre-wrap`}>{props.mal}</span>;
}

export default MalText;
