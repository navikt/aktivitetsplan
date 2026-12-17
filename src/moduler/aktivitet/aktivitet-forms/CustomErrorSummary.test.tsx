import { fireEvent, render, within } from '@testing-library/react';
import React from 'react';
import { expect, it } from 'vitest';

import CustomErrorSummary from './CustomErrorSummary';

it('flytter fokus fra feillenken til feltet i en lukket Shadow DOM', () => {
    const { getByTestId } = render(<div data-testid="skjema-vert" />);
    const root = getByTestId('skjema-vert').attachShadow({ mode: 'closed' });
    const container = root.appendChild(document.createElement('div'));
    const field = container.appendChild(document.createElement('input'));
    field.id = 'veiledere.0.navn';
    const summary = container.appendChild(document.createElement('div'));

    render(<CustomErrorSummary errors={{ navn: { type: 'required', message: 'Du må fylle ut navn', ref: field } }} />, {
        container: summary,
    });

    const link = within(summary).getByRole('link', { name: 'Du må fylle ut navn' });
    link.focus();
    expect(root.activeElement).toBe(link);
    fireEvent.click(link);
    expect(root.activeElement).toBe(field);
});
