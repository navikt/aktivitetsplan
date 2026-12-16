import { z } from 'zod';
import { Motedeltaker, MotedeltakerRolle } from '../../../../datatypes/internAktivitetTypes';

const { BRUKER, VEILEDER } = MotedeltakerRolle;

const deltakerfelt = z.object({
    navn: z.string().trim(),
    roller: z.array(z.nativeEnum(MotedeltakerRolle)),
});

export const veiledereSchema = (skalValideres: boolean) =>
    z.array(deltakerfelt).superRefine((veiledere, ctx) => {
        if (!skalValideres) return;
        veiledere.forEach(({ navn, roller }, index) => {
            if (!navn && (index === 0 || roller.some((rolle) => rolle !== VEILEDER))) {
                ctx.addIssue({
                    code: 'custom',
                    path: [index, 'navn'],
                    message: 'Du må fylle ut navn på veilederen',
                });
            }
        });
    });

export const deltakereSchema = (skalValideres: boolean) =>
    z.array(deltakerfelt).superRefine((deltakere, ctx) => {
        if (!skalValideres) return;
        deltakere.forEach(({ navn, roller }, index) => {
            if (roller.length > 0 && !navn) {
                ctx.addIssue({ code: 'custom', path: [index, 'navn'], message: 'Du må fylle ut navn på deltakeren' });
            }
            if (navn && roller.length === 0) {
                ctx.addIssue({
                    code: 'custom',
                    path: [index, 'roller'],
                    message: 'Du må velge minst én rolle for deltakeren',
                });
            }
        });
    });

export const delOppMotedeltakere = (motedeltakere: Motedeltaker[], innloggetVeileder: string) => {
    const veiledere: Motedeltaker[] = [];
    const deltakere: Motedeltaker[] = [];
    motedeltakere.forEach(({ navn, roller }) => {
        if (roller.includes(BRUKER)) return;
        if (roller.includes(VEILEDER)) {
            veiledere.push({ navn, roller });
        } else if (roller.length > 0) {
            deltakere.push({ navn, roller });
        }
    });
    if (veiledere.length === 0) veiledere.push({ navn: innloggetVeileder, roller: [VEILEDER] });
    return { veiledere, deltakere };
};

export const samleMotedeltakere = (veiledere: Motedeltaker[], deltakere: Motedeltaker[]): Motedeltaker[] => [
    ...veiledere
        .filter(({ navn }) => navn)
        .map(({ navn, roller }) => ({ navn, roller: [VEILEDER, ...roller.filter((rolle) => rolle !== VEILEDER)] })),
    ...deltakere.filter(({ navn, roller }) => navn && roller.length > 0),
];
