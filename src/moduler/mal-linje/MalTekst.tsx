import React from 'react';

interface MalTextProps {
    mal?: string;
    disabled: boolean;
    className?: string;
}

function MalText(props: MalTextProps) {
    if (props.disabled) {
        return <span className={props.className}>Trykk her for å se dine tidligere mål</span>;
    }
    if (!props.mal) {
        return (
            <span className={props.className}>
                Du har ikke skrevet hva målet ditt er. Beskriv målet ditt, gjerne både kortsiktige og langsiktige mål og hva
                slags arbeidsoppgaver du ønsker deg.
            </span>
        );
    }

    return (
        <span className={`${props.className ?? ''} whitespace-pre-wrap`}>
            {props.mal}
        </span>
    );
}

export default MalText;
