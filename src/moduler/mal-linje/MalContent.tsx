import { useErVeileder } from '../../Provider';
import { useNavigate } from 'react-router';
import { useRoutes } from '../../routing/useRoutes';
import { loggMittMalKlikk } from '../../felles-komponenter/utils/logging';
import { logKlikkKnapp } from '../../analytics/analytics';
import { shallowEqual, useSelector } from 'react-redux';
import { Button, Heading } from '@navikt/ds-react';
import { PencilIcon } from '@navikt/aksel-icons';
import React, { useLayoutEffect, useRef } from 'react';
import classNames from 'classnames';
import { selectViserAktivPeriode } from '../oppfolging-status/oppfolging-selector';
import MalText from './MalTekst';

interface MalContentProps {
    mal?: string;
    disabled: boolean;
    erUtvidet: boolean;
    onKanUtvidesChange: (kanUtvides: boolean) => void;
}

function MalContent({ disabled, mal, erUtvidet, onKanUtvidesChange }: MalContentProps) {
    const tekstRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const element = tekstRef.current;
        if (!element || erUtvidet) return;

        const sjekkOmTekstErAvkortet = () => onKanUtvidesChange(element.scrollHeight > element.clientHeight + 1);
        sjekkOmTekstErAvkortet();

        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(sjekkOmTekstErAvkortet);
        observer.observe(element);
        return () => observer.disconnect();
    }, [erUtvidet, mal, disabled, onKanUtvidesChange]);

    return (
        <div ref={tekstRef} id="mitt-mal-tekst" className={classNames('min-w-0', { 'line-clamp-4': !erUtvidet })}>
            <Heading level="2" size="small" className="inline">
                Mitt mål:{' '}
            </Heading>
            <MalText disabled={disabled} mal={mal} />
        </div>
    );
}

interface MalRedigerKnappProps {
    mal?: string;
    disabled: boolean;
}

export function MalRedigerKnapp({ mal, disabled }: MalRedigerKnappProps) {
    const erVeileder = useErVeileder();
    const navigate = useNavigate();
    const { malRoute } = useRoutes();
    const viserInnevaerendePeriode = useSelector(selectViserAktivPeriode, shallowEqual);

    const knappTekst = !mal && !disabled ? 'Sett et mål' : viserInnevaerendePeriode ? 'Rediger' : 'Se tidligere mål';

    const endreMal = (event: React.MouseEvent) => {
        event.stopPropagation();
        navigate(malRoute());
        loggMittMalKlikk(erVeileder);
        logKlikkKnapp(knappTekst);
    };

    return (
        <Button
            onClick={endreMal}
            variant="tertiary"
            size="small"
            icon={<PencilIcon aria-hidden />}
            className="shrink-0"
        >
            <span className="sr-only sm:not-sr-only">{knappTekst}</span>
        </Button>
    );
}

export default MalContent;

