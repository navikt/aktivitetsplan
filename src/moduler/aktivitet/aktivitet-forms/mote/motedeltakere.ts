import { z } from 'zod';
import { Motedeltaker, MotedeltakerRolle } from '../../../../datatypes/internAktivitetTypes';

const { BRUKER, VEILEDER } = MotedeltakerRolle;

const navnefelt = z.object({
    navn: z.string().trim(),
    opprinneligRad: z.number().optional(),
});
const deltakerfelt = navnefelt.extend({ roller: z.array(z.nativeEnum(MotedeltakerRolle)) });

export const veiledereSchema = (skalValideres: boolean) =>
    z.array(navnefelt).superRefine((veiledere, ctx) => {
        if (skalValideres && !veiledere[0]?.navn) {
            ctx.addIssue({
                code: 'custom',
                path: [0, 'navn'],
                message: 'Du må fylle ut navn på veilederen',
            });
        }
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
    const veiledere: z.infer<typeof navnefelt>[] = [];
    const deltakere: z.infer<typeof deltakerfelt>[] = [];
    motedeltakere.forEach(({ navn, roller }, opprinneligRad) => {
        if (roller.includes(BRUKER)) return;
        if (roller.includes(VEILEDER)) veiledere.push({ navn, opprinneligRad });
        const deltakerroller = roller.filter((rolle) => rolle !== VEILEDER);
        if (deltakerroller.length > 0) deltakere.push({ navn, roller: deltakerroller, opprinneligRad });
    });
    if (veiledere.length === 0) veiledere.push({ navn: innloggetVeileder });
    return { veiledere, deltakere };
};

export const samleMotedeltakere = (
    veiledere: z.infer<typeof navnefelt>[],
    deltakere: z.infer<typeof deltakerfelt>[],
): Motedeltaker[] => {
    const utfylteDeltakere = deltakere.filter(({ navn, roller }) => navn && roller.length > 0);
    const deltakerePerRad = new Map(utfylteDeltakere.map((deltaker) => [deltaker.opprinneligRad, deltaker]));
    const sammenslatteRader = new Set<number>();
    const lagredeVeiledere = veiledere.flatMap(({ navn, opprinneligRad }) => {
        if (!navn) return [];
        if (opprinneligRad !== undefined) {
            const deltaker = deltakerePerRad.get(opprinneligRad);
            if (deltaker?.navn === navn) {
                sammenslatteRader.add(opprinneligRad);
                return [{ navn, roller: [VEILEDER, ...deltaker.roller] }];
            }
        }
        return [{ navn, roller: [VEILEDER] }];
    });
    return [
        ...lagredeVeiledere,
        ...utfylteDeltakere
            .filter(({ opprinneligRad }) => opprinneligRad === undefined || !sammenslatteRader.has(opprinneligRad))
            .map(({ navn, roller }) => ({ navn, roller })),
    ];
};
