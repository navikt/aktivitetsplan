import {
    AktivitetBaseProps,
    AlleAktiviteter,
    BrukerType,
    JobbStatusType,
    Kanal,
    Livslopsstatus,
    StillingFraNavSoknadsstatus,
} from './aktivitetTypes';
import { Detalj, Etikett, LenkeMedType, OppgaveLenke } from './eksternAktivitetTypes';
import {
    FellesTransaksjonsTyper,
    MoteTransaksjonsType,
    SamtaleReferatTransaksjonsType,
    StillingFraNavTransaksjonsType,
    StillingTransaksjonsType,
} from './transaksjonstyperTypes';

export type VeilarbAktivitet =
    | SamtalereferatAktivitet
    | MoteAktivitet
    | StillingAktivitet
    | SokeavtaleAktivitet
    | MedisinskBehandlingAktivitet
    | StillingFraNavAktivitet
    | EgenAktivitet
    | EksternAktivitet
    | IJobbAktivitet;

export enum VeilarbAktivitetType {
    EGEN_AKTIVITET_TYPE = 'EGEN',
    STILLING_AKTIVITET_TYPE = 'STILLING',
    SOKEAVTALE_AKTIVITET_TYPE = 'SOKEAVTALE',
    IJOBB_AKTIVITET_TYPE = 'IJOBB',
    BEHANDLING_AKTIVITET_TYPE = 'BEHANDLING',
    MOTE_TYPE = 'MOTE',
    SAMTALEREFERAT_TYPE = 'SAMTALEREFERAT',
    STILLING_FRA_NAV_TYPE = 'STILLING_FRA_NAV',
    EKSTERN_AKTIVITET_TYPE = 'EKSTERNAKTIVITET',
}

export interface EgenAktivitet extends AktivitetBaseProps {
    type: VeilarbAktivitetType.EGEN_AKTIVITET_TYPE;
    hensikt?: string;
    oppfolging?: string;
}

export interface IJobbAktivitet extends AktivitetBaseProps {
    type: VeilarbAktivitetType.IJOBB_AKTIVITET_TYPE;
    fraDato?: string;
    tilDato?: string;
    jobbStatus: JobbStatusType;
    ansettelsesforhold: string;
    arbeidstid: string;
}

export interface SokeavtaleAktivitet extends AktivitetBaseProps {
    type: VeilarbAktivitetType.SOKEAVTALE_AKTIVITET_TYPE;
    antallStillingerSokes?: number;
    antallStillingerIUken?: number;
    avtaleOppfolging?: string;
}

export interface StillingAktivitet extends AktivitetBaseProps<FellesTransaksjonsTyper | StillingTransaksjonsType> {
    type: VeilarbAktivitetType.STILLING_AKTIVITET_TYPE;
    arbeidsgiver?: string;
    kontaktperson?: string;
    arbeidssted?: string;
    stillingsTittel?: string;
}

export interface SamtalereferatAktivitet extends AktivitetBaseProps<
    FellesTransaksjonsTyper | SamtaleReferatTransaksjonsType
> {
    type: VeilarbAktivitetType.SAMTALEREFERAT_TYPE;
    fraDato: string;
    kanal: Kanal;
    referat: string;
    erReferatPublisert: boolean;
}

export enum MotedeltakerRolle {
    ARBEIDSGIVER = 'ARBEIDSGIVER',
    MENTOR_FADDER = 'MENTOR_FADDER',
    VEILEDER = 'VEILEDER',
    TOLK = 'TOLK',
    BRUKER = 'BRUKER',
    JOBBSPESIALIST = 'JOBBSPESIALIST',
    TILTAKSARRANGOR = 'TILTAKSARRANGOR',
    MEDISINSK_BEHANDLER = 'MEDISINSK_BEHANDLER',
    ANNET = 'ANNET',
}

export const motedeltakerRolleTekst: Record<MotedeltakerRolle, string> = {
    ARBEIDSGIVER: 'Arbeidsgiver',
    MENTOR_FADDER: 'Mentor/Fadder',
    VEILEDER: 'Veileder',
    TOLK: 'Tolk',
    BRUKER: 'Bruker',
    JOBBSPESIALIST: 'Jobbspesialist',
    TILTAKSARRANGOR: 'Tiltaksarrangør',
    MEDISINSK_BEHANDLER: 'Medisinsk behandler',
    ANNET: 'Annet',
};

export const motedeltakerRollerMedVeileder = [
    MotedeltakerRolle.ARBEIDSGIVER,
    MotedeltakerRolle.TILTAKSARRANGOR,
    MotedeltakerRolle.JOBBSPESIALIST,
    MotedeltakerRolle.TOLK,
    MotedeltakerRolle.MENTOR_FADDER,
    MotedeltakerRolle.VEILEDER,
    MotedeltakerRolle.MEDISINSK_BEHANDLER,
    MotedeltakerRolle.ANNET,
].map((rolle) => ({ label: motedeltakerRolleTekst[rolle], value: rolle }));

export const motedeltakerRoller = motedeltakerRollerMedVeileder.filter(
    ({ value }) => value !== MotedeltakerRolle.VEILEDER,
);

export interface Motedeltaker {
    navn: string;
    roller: MotedeltakerRolle[];
}

export interface MoteAktivitet extends AktivitetBaseProps<FellesTransaksjonsTyper | MoteTransaksjonsType> {
    type: VeilarbAktivitetType.MOTE_TYPE;
    fraDato: string;
    tilDato: string;
    klokkeslett: string;
    varighet: string;
    kanal: Kanal;
    adresse: string;
    beskrivelse: string;
    forberedelser: string;
    referat: string;
    erReferatPublisert: boolean;
    motedeltakere?: Motedeltaker[] | null;
}

export interface MedisinskBehandlingAktivitet extends AktivitetBaseProps {
    type: VeilarbAktivitetType.BEHANDLING_AKTIVITET_TYPE;
    fraDato: string;
    tilDato: string;
    behandlingType: string;
    behandlingSted: string;
    effekt: string; //TODO: Rename i api, mål for behandlingen
    behandlingOppfolging: string; //oppfølging fra nav, utgått
    beskrivelse: string;
}

export interface KontaktInfo {
    navn: string;
    tittel: string;
    mobil: string;
}

export interface CvKanDelesData {
    kanDeles: boolean;
    endretTidspunkt: Date;
    avtaltDato: Date;
    endretAv: string;
    endretAvType: BrukerType;
}

export interface StillingFraNavAktivitet extends AktivitetBaseProps<
    FellesTransaksjonsTyper | StillingFraNavTransaksjonsType
> {
    type: VeilarbAktivitetType.STILLING_FRA_NAV_TYPE;
    stillingFraNavData: StillingFraNavAktivitetData;
}

export interface StillingFraNavAktivitetData {
    cvKanDelesData?: CvKanDelesData;
    soknadsfrist: string;
    svarfrist: string;
    arbeidsgiver: string;
    bestillingsId: string;
    stillingsId: string;
    arbeidssted: string;
    kontaktpersonData: KontaktInfo;
    soknadsstatus?: StillingFraNavSoknadsstatus;
    detaljer?: string;
    livslopsstatus: Livslopsstatus;
}

export function isSamtaleOrMote(aktivitet: AlleAktiviteter): aktivitet is SamtalereferatAktivitet | MoteAktivitet {
    return (
        aktivitet.type === VeilarbAktivitetType.SAMTALEREFERAT_TYPE || aktivitet.type === VeilarbAktivitetType.MOTE_TYPE
    );
}

export const isEksternAktivitet = (aktivitet: AlleAktiviteter): aktivitet is EksternAktivitet => {
    return aktivitet.type === VeilarbAktivitetType.EKSTERN_AKTIVITET_TYPE;
};

export interface EksternAktivitet extends AktivitetBaseProps {
    type: VeilarbAktivitetType.EKSTERN_AKTIVITET_TYPE;
    eksternAktivitet: EksternAktivitetData;
}

export interface EksternAktivitetData {
    type: EksternAktivitetType;
    oppgave?: OppgaveLenke;
    handlinger?: LenkeMedType[];
    detaljer?: Detalj[];
    etiketter?: Etikett[];
}

export enum EksternAktivitetType {
    ARENA_TILTAK_TYPE = 'ARENA_TILTAK',
    MIDL_LONNSTILSKUDD_TYPE = 'MIDLERTIDIG_LONNSTILSKUDD',
    VARIG_LONNSTILSKUDD_TYPE = 'VARIG_LONNSTILSKUDD',
    FIREARIG_LONNSTILSKUDD = 'FIREARIG_LONNSTILSKUDD',
    SOMMERJOBB = 'SOMMERJOBB',
    ARBEIDSTRENING = 'ARBEIDSTRENING',
    VARIG_TILRETTELAGT_ARBEID_I_ORDINAER_VIRKSOMHET = 'VARIG_TILRETTELAGT_ARBEID_I_ORDINAER_VIRKSOMHET',
    MENTOR = 'MENTOR',
    INDOPPFAG = 'INDOPPFAG',
    ARBFORB = 'ARBFORB',
    AVKLARAG = 'AVKLARAG',
    VASV = 'VASV',
    ARBRRHDAG = 'ARBRRHDAG',
    DIGIOPPARB = 'DIGIOPPARB',
    JOBBK = 'JOBBK',
    GRUPPEAMO = 'GRUPPEAMO',
    GRUFAGYRKE = 'GRUFAGYRKE',
    REKRUTTERINGSTREFF = 'REKRUTTERINGSTREFF',
    ENKELAMO = 'ENKELAMO',
    ENKFAGYRKE = 'ENKFAGYRKE',
    HOYEREUTD = 'HOYEREUTD',
    ARBEIDSMARKEDSOPPLAERING = 'ARBEIDSMARKEDSOPPLAERING',
    NORSKOPPLAERING_GRUNNLEGGENDE_FERDIGHETER_FOV = 'NORSKOPPLAERING_GRUNNLEGGENDE_FERDIGHETER_FOV',
    STUDIESPESIALISERING = 'STUDIESPESIALISERING',
    FAG_OG_YRKESOPPLAERING = 'FAG_OG_YRKESOPPLAERING',
    HOYERE_YRKESFAGLIG_UTDANNING = 'HOYERE_YRKESFAGLIG_UTDANNING',
    TILRETTELAGT_ARBEID_ORDINAER = 'TILRETTELAGT_ARBEID_ORDINAER',
    WORKOP = 'WORKOP',
    DELE_CV_MED_ARBEIDSGIVER = 'DELE_CV_MED_ARBEIDSGIVER',
}
