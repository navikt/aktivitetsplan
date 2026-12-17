import { z } from 'zod';
import { VeilederInfo } from '../datatypes/types';
import { VEILEDER_BASE_URL } from '../environment';
import { getAsJson } from './utils';

export const fetchVeilederInfo = (): Promise<VeilederInfo> =>
    getAsJson(`${VEILEDER_BASE_URL}/veileder/me`, 'fetchVeilederInfo');

const enhetsveiledereSchema = z.object({
    veilederListe: z.array(z.object({ ident: z.string(), navn: z.string() })),
});

export const fetchEnhetsveiledere = async (enhetId: string): Promise<Pick<VeilederInfo, 'ident' | 'navn'>[]> => {
    const respons: unknown = await getAsJson(`${VEILEDER_BASE_URL}/enhet/${enhetId}/veiledere`, 'fetchEnhetsveiledere');
    return enhetsveiledereSchema.parse(respons).veilederListe;
};
