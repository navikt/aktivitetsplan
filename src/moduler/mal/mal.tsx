import { ReadMore } from '@navikt/ds-react';
import React, { useRef } from 'react';
import { shallowEqual, useSelector } from 'react-redux';
import { useNavigate } from 'react-router';

import { CONFIRM } from '../../felles-komponenter/hooks/useConfirmOnBeforeUnload';
import { useRoutes } from '../../routing/useRoutes';
import MalContainer from './mal-container';
import MalHistorikk from './mal-historikk';
import { MalModal } from './mal-modal';
import { selectMalListe } from './malliste-selector';
import { ReadWriteMode, selectReadWriteMode } from '../../utils/readOrWriteModeSlice';
import useSidetittel from '../../felles-komponenter/hooks/useSidetittel';

const Mal = () => {
    const readOnly = useSelector(selectReadWriteMode, shallowEqual) == ReadWriteMode.READ;
    const historiskeMal = useSelector(selectMalListe, shallowEqual);
    const isDirty = useRef(false);

    const navigate = useNavigate();
    const { hovedsideRoute } = useRoutes();

    const onModalRequestClosed = () => {
        if (!isDirty.current || window.confirm(CONFIRM)) {
            navigate(hovedsideRoute());
            return true;
        }
        return false;
    };

    useSidetittel("Mitt mål")

    return (
        <MalModal
            onRequestClosed={onModalRequestClosed}
            heading={readOnly ? 'Mitt mål fra en tidligere periode' : 'Rediger mitt mål'}
        >
            <div>
                <ReadMore className="mb-8" header="Tips til mål" defaultOpen={historiskeMal.length === 0}>
                    Skriv noen ord om hva som er målet ditt slik at vi kan hjelpe deg bedre.
                    <ul className="list-disc mt-4 pl-8">
                        <li>Hva er målet på kort og på lang sikt?</li>
                        <li>Hva slags jobb ønsker du deg?</li>
                    </ul>
                </ReadMore>
                <section>
                    <MalContainer onLagre={onModalRequestClosed} dirtyRef={isDirty} />
                    <MalHistorikk />
                </section>
            </div>
        </MalModal>
    );
};

export default Mal;
