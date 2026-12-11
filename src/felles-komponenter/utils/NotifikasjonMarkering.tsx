import React from 'react';

interface LenkeknappProps {
    visible: boolean;
    label?: string;
}

const NotifikasjonMarkering = ({ visible, label = 'Ulest aktivitet' }: LenkeknappProps) => {
    if (!visible) {
        return null;
    }

    return (
        <div className="w-2.5 m-1">
            <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={label} focusable={false}>
                <circle cx="50" cy="50" r="50" fill="#0067c5" />
            </svg>
        </div>
    );
};

export default NotifikasjonMarkering;
