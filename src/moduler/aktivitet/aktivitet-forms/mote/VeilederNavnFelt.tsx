import { MagnifyingGlassIcon } from '@navikt/aksel-icons';
import { BodyShort, Button, Popover, UNSAFE_Combobox } from '@navikt/ds-react';
import React, { useEffect, useRef, useState } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import { sokMedarbeidere } from '../../../../api/veilederAPI';
import type { VeilederInfo } from '../../../../datatypes/types';
import type { MoteAktivitetFormValuesInner } from './MoteAktivitetForm';

type Veileder = Pick<VeilederInfo, 'ident' | 'navn'>;
type SokStatus = 'ikke-startet' | 'laster' | 'ferdig' | 'feilet';

interface Props {
    id: string;
    index: number;
    veiledere: Veileder[];
    enhetStatus: SokStatus;
    kanSoke: boolean;
}

const VeilederNavnFelt = ({ id, index, veiledere, enhetStatus, kanSoke }: Props) => {
    const name = `veiledere.${index}.navn` as const;
    const { control, setFocus } = useFormContext<MoteAktivitetFormValuesInner>();
    const { field, fieldState } = useController({ control, name });
    const feltRef = useRef<HTMLDivElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const ignorerNesteFokus = useRef(false);
    const ignorerNesteTomming = useRef(false);
    const sisteSok = useRef(0);
    const [harSokt, setHarSokt] = useState(false);
    const [popupApen, setPopupApen] = useState(false);
    const [sokStatus, setSokStatus] = useState<SokStatus>('ikke-startet');
    const [treff, setTreff] = useState<Veileder[]>([]);
    const soketekst = (field.value ?? '').trim();
    const harEnhetstreff = veiledere.some((veileder) =>
        `${veileder.navn} (${veileder.ident})`.toLocaleLowerCase().includes(soketekst.toLocaleLowerCase()),
    );
    const visUtvidetSok = kanSoke && harSokt && soketekst.length > 0 && enhetStatus !== 'laster' && !harEnhetstreff;
    const viserMedarbeidere = sokStatus === 'ferdig' && treff.length > 0;
    const visPopup = visUtvidetSok && !viserMedarbeidere && popupApen;
    const enhetMelding = enhetStatus === 'ferdig' ? 'Ingen treff på enheten.' : 'Kunne ikke hente veiledere på enheten.';
    const valgbareVeiledere = viserMedarbeidere ? treff : veiledere;
    const valg = valgbareVeiledere.map((veileder) => ({
        label: `${veileder.navn} (${veileder.ident})`,
        value: veileder.ident,
    }));
    const inneholderKontrolltegn = /\p{Cc}/u.test(soketekst);
    const gyldigSoketekst = soketekst.length >= 3 && soketekst.length <= 100 && !inneholderKontrolltegn;
    const sokebegrensning = soketekst.length < 3
        ? 'Skriv minst 3 tegn for å søke i hele Nav.'
        : soketekst.length > 100
          ? 'Søket kan ikke være lengre enn 100 tegn.'
          : inneholderKontrolltegn
            ? 'Søket inneholder ugyldige tegn.'
            : undefined;
    const sokeveiledning = sokStatus === 'laster'
        ? 'Søker etter medarbeidere …'
        : sokebegrensning ?? 'Trykk Tab for å søke i hele Nav.';

    useEffect(() => () => {
        sisteSok.current += 1;
    }, []);

    const nullstillSok = () => {
        sisteSok.current += 1;
        setSokStatus('ikke-startet');
        setTreff([]);
    };

    const sok = async () => {
        const sokId = ++sisteSok.current;
        setSokStatus('laster');
        setFocus(name);
        try {
            const medarbeidere = await sokMedarbeidere(soketekst);
            if (sokId !== sisteSok.current) return;
            setTreff(medarbeidere.map(({ navn, navIdent }) => ({ navn, ident: navIdent })));
            setSokStatus('ferdig');
            const root = inputRef.current?.getRootNode() as Document | ShadowRoot | undefined;
            if (medarbeidere.length > 0 && root?.activeElement === inputRef.current) {
                inputRef.current?.click();
            }
        } catch {
            if (sokId !== sisteSok.current) return;
            setSokStatus('feilet');
        }
    };

    return (
        <div
            ref={feltRef}
            className="relative"
            onClickCapture={(event) => {
                if (event.target === inputRef.current) setPopupApen(true);
            }}
            onKeyDownCapture={(event) => {
                if (event.key === 'Escape' && visPopup) {
                    event.preventDefault();
                    event.stopPropagation();
                    setPopupApen(false);
                    if (event.target !== inputRef.current) {
                        ignorerNesteFokus.current = true;
                        setFocus(name);
                    }
                } else if (event.key === 'ArrowDown' && visUtvidetSok && !viserMedarbeidere) {
                    setPopupApen(true);
                }
            }}
        >
            <UNSAFE_Combobox
                ref={(element) => {
                    inputRef.current = element;
                    field.ref(element);
                }}
                id={`deltaker-navn-${id}`}
                name={name}
                size="small"
                label={`Veileder ${index + 1}`}
                hideLabel
                description={visPopup ? `${enhetMelding} ${sokeveiledning}` : undefined}
                placeholder="Søk på navn eller Nav-ident"
                options={valg}
                filteredOptions={viserMedarbeidere ? valg : undefined}
                selectedOptions={[]}
                shouldShowSelectedOptions={false}
                isListOpen={visUtvidetSok && !viserMedarbeidere ? false : undefined}
                value={field.value}
                onFocus={() => {
                    if (ignorerNesteFokus.current) {
                        ignorerNesteFokus.current = false;
                    } else {
                        setPopupApen(true);
                    }
                }}
                onChange={(verdi) => {
                    if (ignorerNesteTomming.current && verdi === '') {
                        ignorerNesteTomming.current = false;
                        return;
                    }
                    ignorerNesteTomming.current = false;
                    if (verdi !== field.value) {
                        nullstillSok();
                        setHarSokt(true);
                        setPopupApen(true);
                    }
                    field.onChange(verdi);
                }}
                onBlur={field.onBlur}
                onClear={(event) => {
                    if (event.type === 'blur') ignorerNesteTomming.current = true;
                }}
                onToggleSelected={(ident, isSelected) => {
                    ignorerNesteTomming.current = true;
                    const valgtNavn = valgbareVeiledere.find((veileder) => veileder.ident === ident)?.navn ?? '';
                    nullstillSok();
                    setHarSokt(false);
                    field.onChange(isSelected ? valgtNavn : '');
                }}
                error={fieldState.error?.message}
            />
            {visUtvidetSok && !viserMedarbeidere && (
                <Popover
                    open={visPopup}
                    anchorEl={feltRef.current}
                    onClose={() => setPopupApen(false)}
                    placement="bottom-start"
                    strategy="absolute"
                    className="w-full rounded-(--ax-radius-8)"
                >
                    <Popover.Content>
                        <BodyShort size="small" role="status">{enhetMelding}</BodyShort>
                        {sokebegrensning && <BodyShort size="small">{sokebegrensning}</BodyShort>}
                        <Button
                            type="button"
                            size="small"
                            variant="tertiary"
                            className="mt-2"
                            icon={<MagnifyingGlassIcon aria-hidden />}
                            aria-label={`Søk i hele Nav for veileder ${index + 1}`}
                            onClick={sok}
                            disabled={!gyldigSoketekst || sokStatus === 'laster'}
                        >
                            Søk i hele Nav
                        </Button>
                        <div role="status" aria-live="polite">
                            {sokStatus === 'laster' && <BodyShort size="small">Søker etter medarbeidere …</BodyShort>}
                            {sokStatus === 'feilet' && <BodyShort size="small">Kunne ikke søke etter medarbeidere. Prøv igjen.</BodyShort>}
                            {sokStatus === 'ferdig' && treff.length === 0 && <BodyShort size="small">Fant ingen medarbeidere i Nav.</BodyShort>}
                        </div>
                    </Popover.Content>
                </Popover>
            )}
            <div role="status" aria-live="polite">
                {viserMedarbeidere && <BodyShort size="small">{treff.length} treff i hele Nav.</BodyShort>}
            </div>
        </div>
    );
};

export default VeilederNavnFelt;




