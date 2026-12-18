import { act, fireEvent, render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { afterEach, expect, it, vi } from 'vitest';
import VeilederNavnFelt from './VeilederNavnFelt';

afterEach(() => vi.restoreAllMocks());

it('viser popup og søkeresultater i shadow DOM', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(JSON.stringify([{ navn: 'Hansen, Hedda', navIdent: 'Z111111', enheter: [] }]), { status: 200 }),
    );
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: 'closed' });
    const container = document.createElement('div');
    shadow.appendChild(container);
    const Form = () => {
        const form = useForm({ defaultValues: { veiledere: [{ navn: '' }] } });
        return (
            <FormProvider {...form}>
                <VeilederNavnFelt id="test" index={0} veiledere={[]} enhetStatus="ferdig" kanSoke />
            </FormProvider>
        );
    };
    const view = render(<Form />, { container });
    try {
        const user = userEvent.setup();
        const felt = within(container).getByRole('combobox', { name: 'Veileder 1' });
        act(() => felt.focus());
        fireEvent.change(felt, { target: { value: 'Han' } });
        await user.click(await within(container).findByRole('button', { name: 'Søk i hele Nav for veileder 1' }));
        expect(await within(container).findByRole('option', { name: 'Hansen, Hedda (Z111111)' })).toBeVisible();
        expect(shadow.activeElement).toBe(felt);
    } finally {
        view.unmount();
        host.remove();
    }
});

