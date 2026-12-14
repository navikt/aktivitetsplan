import { gitt } from '../../testUtils/store/mockStoreBuilder';
import { render, waitFor } from '@testing-library/react';
import { WrappedComponent } from '../../testUtils/WrappedHovedside';
import { Route, Routes } from 'react-router';
import InformasjonModal from './informasjon-modal';

vi.mock('../../api/lestAPI', () => ({
    postLest: vi.fn().mockResolvedValue(undefined),
}));

describe('useSidetittel', () => {
    it('setter sidetittel når informasjonmodalen åpnes', async () => {
        const store = gitt().createStore();
        render(
            <WrappedComponent initialEntries={['/informasjon']} store={store}>
                <Routes>
                    <Route path="/informasjon" element={<InformasjonModal />} />
                </Routes>
            </WrappedComponent>,
        );
        await waitFor(() => expect(document.title).toBe('Hva er aktivitetsplanen? - Aktivitetsplan'));
    });
});
