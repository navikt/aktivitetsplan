import { createBrowserRouter, createHashRouter, Navigate, Params, RouteObject, useParams } from 'react-router';
import React from 'react';
import { Dispatch } from '../store/store';
import Hovedside from '../hovedside/Hovedside';
import { aktivitetsVisningLoader, initialPageLoader, malLoader } from './loaders';
import LeggTilNyttAktivitetsKort from '../moduler/aktivitet/ny-aktivitet/LeggTilNyttAktivitetsKort';
import NyAktivitetForm, { AktivitetRoutes, aktivitetHeadings } from '../moduler/aktivitet/ny-aktivitet/NyAktivitetForm';
import AktivitetvisningContainer from '../moduler/aktivitet/visning/AktivitetvisningContainer';
import EndreAktivitet from '../moduler/aktivitet/rediger/EndreAktivitet';
import AvbrytAktivitet from '../moduler/aktivitet/avslutt/AvbrytAktivitet';
import FullforAktivitet from '../moduler/aktivitet/avslutt/FullforAktivitet';
import InformasjonModal from '../moduler/informasjon/informasjon-modal';
import AktivitetsplanPrint, { aktivitetsplanPrintLoader } from '../moduler/utskrift/AktivitetsplanPrint';
import Mal from '../moduler/mal/mal';
import { arkivLoader, JournalforingPage } from '../moduler/journalforing/JournalforingPage';
import { BasePage } from '../BasePage';
import { useErVeileder } from '../Provider';
import Navigasjonslinje from '../moduler/verktoylinje/Navigasjonslinje';
import { AktivitetsVersjonVisningContainer } from '../moduler/aktivitet/visning/versjoner/AktivitetsVersjonVisningContainer';
import { aktivitetsVersjonVisningLoader } from '../moduler/aktivitet/visning/versjoner/aktivitet-versjon-slice';
import { ModalRoute } from './ModalRoute';
import RuteSidetittel from './RuteSidetittel';
import { selectAktivitetMedId } from '../moduler/aktivitet/aktivitetlisteSelector';
import { RootState } from '../store/rootReducer';

const baseName = 'aktivitetsplan';

const RedirectToAktivitetWithoutFnr = () => {
    const params = useParams();
    const erVeileder = useErVeileder();
    return <Navigate replace to={`${erVeileder ? '/' + baseName : ''}/aktivitet/vis/` + params.id} />;
};

// Sentry need to wrap createBrowserRouter to understand routes
export const createRouterWithWrapper =
    (wrapper?: typeof createBrowserRouter) =>
    (
        dispatch: Dispatch,
        isVeileder: boolean,
        aktivEnhet: string | undefined,
    ): ReturnType<typeof createBrowserRouter> => {
        if (import.meta.env.VITE_USE_HASH_ROUTER === 'true') {
            return createHashRouter(routingConfig(dispatch, isVeileder, aktivEnhet));
        }
        return wrapper
            ? wrapper(routingConfig(dispatch, isVeileder, aktivEnhet))
            : createBrowserRouter(routingConfig(dispatch, isVeileder, aktivEnhet));
    };

const OnlyNavigasjonsLinjeSkeleton = () => {
    return (
        <main id="maincontent" className="hovedside">
            <div className="flex items-center flex-col w-full h-full">
                <div className="container flex flex-col gap-y-6">
                    <Navigasjonslinje />
                </div>
            </div>
        </main>
    );
};

export const routingConfig: (
    dispatch: Dispatch,
    isVeileder: boolean,
    aktivEnhet: string | undefined,
) => RouteObject[] = (dispatch, isVeileder, aktivEnhet) => [
    {
        path: isVeileder ? `/${baseName}` : '/',
        // Don't reload essential data on every page navigation
        element: (
            <>
                <RuteSidetittel />
                <BasePage />
            </>
        ),
        loader: initialPageLoader(dispatch, isVeileder),
        id: 'root',
        HydrateFallback: OnlyNavigasjonsLinjeSkeleton,
        children: [
            {
                path: '',
                element: <Hovedside />,
                children: [
                    {
                        path: 'mal',
                        loader: malLoader(dispatch),
                        element: <Mal />,
                        handle: { sidetittel: 'Mitt mål' },
                    },
                    {
                        path: 'informasjon',
                        element: <InformasjonModal />,
                        handle: { sidetittel: 'Hva er aktivitetsplanen?' },
                    },
                    {
                        path: 'aktivitet',
                        children: [
                            { path: 'ny', element: <LeggTilNyttAktivitetsKort /> },
                            {
                                path: 'ny/*',
                                element: <NyAktivitetForm />,
                                handle: {
                                    sidetittel: (params: Params) => {
                                        const heading = aktivitetHeadings[params['*'] as AktivitetRoutes];
                                        return heading && `Ny aktivitet: ${heading}`;
                                    },
                                },
                            },
                            {
                                path: 'vis',
                                element: <ModalRoute />,
                                children: [
                                    {
                                        id: 'aktivitetsVisning',
                                        path: ':id',
                                        element: <AktivitetvisningContainer />,
                                        loader: aktivitetsVisningLoader(dispatch),
                                        handle: {
                                            sidetittel: (params: Params, state: RootState) =>
                                                params.id ? selectAktivitetMedId(state, params.id)?.tittel : undefined,
                                        },
                                    },
                                    {
                                        id: 'aktivitetsVersjonVisning',
                                        path: ':id/versjon/:versjon',
                                        element: <AktivitetsVersjonVisningContainer />,
                                        loader: aktivitetsVersjonVisningLoader(dispatch),
                                    },
                                ],
                            },
                            { path: 'endre/:id', element: <EndreAktivitet /> },
                            { path: 'avbryt/:id', element: <AvbrytAktivitet /> },
                            { path: 'fullfor/:id', element: <FullforAktivitet /> },
                        ],
                    },
                ],
            },
            {
                path: 'utskrift/:oppfolgingsperiodeId',
                loader: aktivitetsplanPrintLoader(dispatch, isVeileder, aktivEnhet),
                element: <AktivitetsplanPrint />,
                handle: { sidetittel: 'Skriv ut' } ,
            },
            {
                path: 'journalforing/:oppfolgingsperiodeId',
                loader: arkivLoader(dispatch, aktivEnhet),
                element: <JournalforingPage />,
            },
            { path: ':fnr/aktivitet/vis/:id', element: <RedirectToAktivitetWithoutFnr /> },
            { path: 'aktivitet/vis/:id', element: <RedirectToAktivitetWithoutFnr /> },
            { path: '*', element: <Navigate replace to={isVeileder ? `/${baseName}` : '/'} /> },
        ],
    },
    { path: 'aktivitet/vis/:id', element: <RedirectToAktivitetWithoutFnr /> },
    { path: '*', element: <Navigate replace to={isVeileder ? `/${baseName}` : '/'} /> },
];
