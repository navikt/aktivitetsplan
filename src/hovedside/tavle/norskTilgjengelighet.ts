import { Accessibility } from '@dnd-kit/dom';
import type { DragDropProvider } from '@dnd-kit/react';

import { AktivitetskortDragData, DROP_TYPE_AKTIVITETSKORT } from '../../moduler/aktivitet/aktivitet-kort/dragAndDropSlice';
import { aktivitetStatusMap } from '../../utils/textMappers';
import { aktivitetDropTargetStatus } from './tavleUtils';

type Plugins = NonNullable<React.ComponentProps<typeof DragDropProvider>['plugins']>;
type AccessibilityOptions = NonNullable<ConstructorParameters<typeof Accessibility>[1]>;

const tittel = (source: { type?: unknown; data?: unknown } | null | undefined) =>
    source?.type === DROP_TYPE_AKTIVITETSKORT
        ? (source.data as AktivitetskortDragData).aktivitet.tittel
        : 'aktivitet';

const kolonneNavn = (operation: Parameters<typeof aktivitetDropTargetStatus>[0]) => {
    const status = aktivitetDropTargetStatus(operation);
    return status ? aktivitetStatusMap[status] : undefined;
};

const alternativer: AccessibilityOptions = {
    screenReaderInstructions: {
        draggable:
            'Trykk Enter for å åpne aktiviteten. Trykk mellomrom for å flytte den til en annen kolonne, bruk piltastene for å velge kolonne, og trykk mellomrom igjen for å slippe. Trykk Escape for å avbryte.',
    },
    announcements: {
        dragstart: ({ operation }) => `Løftet aktiviteten ${tittel(operation.source)}.`,
        dragover: ({ operation }) => {
            const kolonne = kolonneNavn(operation);
            return kolonne ? `Aktiviteten ${tittel(operation.source)} er over kolonnen ${kolonne}.` : undefined;
        },
        dragend: ({ operation, canceled }) => {
            if (canceled) return `Flyttingen av ${tittel(operation.source)} ble avbrutt.`;
            const kolonne = kolonneNavn(operation);
            return kolonne
                ? `Slapp aktiviteten ${tittel(operation.source)} i kolonnen ${kolonne}.`
                : `Slapp aktiviteten ${tittel(operation.source)}.`;
        },
    },
};

const norskTilgjengelighet = Accessibility.configure(alternativer);

export const medNorskTilgjengelighet: Plugins = (defaults) =>
    defaults.map((plugin) => (plugin === Accessibility ? norskTilgjengelighet : plugin));
