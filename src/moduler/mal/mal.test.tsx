import { gitt } from '../../testUtils/store/mockStoreBuilder';
import { render, waitFor } from '@testing-library/react';
import { WrappedComponent } from '../../testUtils/WrappedHovedside';
import { Route, Routes } from 'react-router';
import Mal from './mal';

describe('useSidetittel', () => {

    it('setter sidetittel for mitt mål', async () => {
        const store = gitt().createStore();
        render(
            <WrappedComponent initialEntries={["/mal"]} store={store}>
                <Routes>
                    <Route path="/mal" element={<Mal />} />
                </Routes>
            </WrappedComponent>,
        );
        await waitFor(() => expect(document.title).toBe('Mitt mål - Aktivitetsplan'));
    });
})

