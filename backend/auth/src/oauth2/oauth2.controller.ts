/*
SPDX-License-Identifier: LGPL-3.0-or-later
File Name: oauth2.controller.ts
Author: Gwenaël Hubler, Stephane Fievez, Roman Lopes, Alexandre Kévin De Freitas Martins, Bouna Diallo
Creation Date: 2023
Description: Controller for oauth2

Copyright (c) 2023 Afonso Barracha
Copyright (c) 2023 Tux Inc.
*/

import {
    BadRequestException,
    Body,
    Controller,
    Get,
    HttpStatus,
    Inject,
    Logger,
    Post,
    Query,
    Req,
    Res,
    UnauthorizedException,
    UseGuards,
} from "@nestjs/common";
import { randomBytes } from "crypto";
import { safeEqual } from "@tuxify/common";
import { setRefreshCookie } from "../common/utils/refresh-cookie.util.js";
import {
    IFacebookUser,
    IGitHubUser,
    IGoogleUser,
    IMicrosoftUser,
} from "./interfaces/user-response.interface.js";
import { FastifyReply, FastifyRequest } from "fastify";
import { ConfigService } from "@nestjs/config";
import { Oauth2Service } from "./oauth2.service.js";
import { OAuthFlagGuard } from "./guards/oauth-flag.guard.js";
import { Public } from "../auth/decorators/public.decorator.js";
import { CallbackQueryDto } from "./dtos/callback-query.dto.js";
import { OAuthProvidersEnum } from "../users/enums/oauth-providers.enum.js";
import { ApiNotFoundResponse, ApiResponse, ApiTags } from "@nestjs/swagger";
import { FastifyThrottlerGuard } from "../auth/guards/fastify-throttler.guard.js";
import { IAuthResponseTokensInterface } from "./interfaces/auth-response-tokens.interface.js";
import { AppleSignIn, type AppleCallbackBody } from "./apple.js";
import {
    APP_EXCHANGE_STORE,
    APP_EXCHANGE_TTL_MS,
    type AppExchangeStore,
    isCodeChallenge,
    isCodeVerifier,
    newExchangeCode,
    redeem,
} from "./app-exchange.js";

/** Injection token of the AppleSignIn (null when Apple is not configured). */
export const APPLE_SIGN_IN = "APPLE_SIGN_IN";

/** Query of the login start: client=app and the PKCE challenge for the app. */
interface LoginStartQuery {
    client?: string;
    code_challenge?: string;
    code_challenge_method?: string;
}

/* The `Oauth2Controller` class handles OAuth2 authentication and redirects users
to the respective OAuth providers for login and callback. */
@ApiTags("Oauth2")
@Controller("api/auth/ext")
@UseGuards(FastifyThrottlerGuard)
export class Oauth2Controller {
    /** Signed cookie binding an OAuth login to the browser that started it. */
    private static readonly STATE_COOKIE = "oauth_state";
    private static readonly STATE_TTL_SECONDS = 600;
    /** Signed cookie: the login runs for the mobile app, with this challenge. */
    private static readonly APP_COOKIE = "oauth_app";

    private readonly logger = new Logger(Oauth2Controller.name);
    private readonly url: string;
    private readonly cookieName: string;
    private readonly refreshTime: number;
    private readonly testing: boolean;
    private readonly appRedirect: string;

    /**
     * The constructor initializes the class with necessary dependencies and
     * retrieves configuration values.
     * @param {Oauth2Service} oauth2Service - The `oauth2Service` parameter is an
     * instance of the `Oauth2Service` class. It is used to handle OAuth2
     * authentication and authorization processes.
     * @param {ConfigService} configService - The `configService` is a service
     * that provides access to configuration values in your application. It is
     * used to retrieve values from your application's configuration file or
     * environment variables. In this case, it is used to retrieve values for the
     * `domain`, `REFRESH_COOKIE`, `jwt.refresh.time`, and
     */
    constructor(
        private readonly oauth2Service: Oauth2Service,
        private readonly configService: ConfigService,
        @Inject(APP_EXCHANGE_STORE)
        private readonly appExchanges: AppExchangeStore,
        @Inject(APPLE_SIGN_IN)
        private readonly apple: AppleSignIn | null,
    ) {
        this.url = `${this.configService.get<string>("domain")}`;
        this.cookieName = this.configService.get<string>("REFRESH_COOKIE");
        this.refreshTime = this.configService.get<number>("jwt.refresh.time");
        this.testing = this.configService.get<boolean>("testing");
        // App Link / Universal Link that opens the mobile app
        this.appRedirect =
            this.configService.get<string>("oauth2.appRedirect") ??
            `${this.url}/oauth/app`;
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.MICROSOFT))
    @Get("microsoft")
    @ApiResponse({
        description: "Redirects to Microsoft OAuth2 login page",
        status: HttpStatus.TEMPORARY_REDIRECT,
    })
    @ApiNotFoundResponse({
        description: "OAuth2 is not enabled for Microsoft",
    })

    /**
     * The function redirects the user to the Microsoft OAuth provider.
     * @param {FastifyReply} res - The `res` parameter is an object representing
     * the response that will be sent back to the client. It is of type
     * `FastifyReply`, which is a class provided by the Fastify framework for
     * handling HTTP responses.
     * @returns the result of the `startRedirect` method with the `res` parameter
     * and the `OAuthProvidersEnum.MICROSOFT` argument.
     */
    public microsoft(
        @Query() query: LoginStartQuery,
        @Res() res: FastifyReply,
    ): FastifyReply {
        return this.startRedirect(res, OAuthProvidersEnum.MICROSOFT, query);
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.MICROSOFT))
    @Get("microsoft/callback")
    @ApiResponse({
        description: "Redirects to the frontend with the JWT token",
        status: HttpStatus.PERMANENT_REDIRECT,
    })
    @ApiNotFoundResponse({
        description: "OAuth2 is not enabled for Microsoft",
    })

    /**
     * The function `microsoftCallback` is an asynchronous function that handles
     * the callback from Microsoft OAuth provider, retrieves user data, and then
     * logs in the user and redirects them.
     * @param {CallbackQueryDto} cbQuery - The `cbQuery` parameter is of type
     * `CallbackQueryDto`. It is used to retrieve the callback query data from the
     * request.
     * @param {FastifyReply} res - The `res` parameter is the response object that
     * is used to send the response back to the client. It is of type
     * `FastifyReply`, which is a response object provided by the Fastify
     * framework.
     * @returns a Promise that resolves to a FastifyReply object.
     */
    public async microsoftCallback(
        @Query() cbQuery: CallbackQueryDto,
        @Req() req: FastifyRequest,
        @Res() res: FastifyReply,
    ): Promise<FastifyReply> {
        const provider = OAuthProvidersEnum.MICROSOFT;
        this.checkState(req, res, provider, cbQuery.state);
        const { displayName, mail, tokens } =
            await this.oauth2Service.getUserData<IMicrosoftUser>(
                provider,
                cbQuery,
            );
        return this.loginAndRedirect(
            req,
            res,
            provider,
            mail,
            displayName,
            tokens,
        );
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.GOOGLE))
    @Get("google")
    @ApiResponse({
        description: "Redirects to Google OAuth2 login page",
        status: HttpStatus.TEMPORARY_REDIRECT,
    })
    @ApiNotFoundResponse({
        description: "OAuth2 is not enabled for Google",
    })

    /**
     * The function redirects the user to the Google OAuth provider.
     * @param {FastifyReply} res - The `res` parameter is an object representing
     * the response that will be sent back to the client. It is of type
     * `FastifyReply`, which is a class provided by the Fastify framework for
     * handling HTTP responses.
     * @returns the result of the `startRedirect` method with the `res` parameter
     * and the `OAuthProvidersEnum.GOOGLE` argument.
     */
    public google(
        @Query() query: LoginStartQuery,
        @Res() res: FastifyReply,
    ): FastifyReply {
        return this.startRedirect(res, OAuthProvidersEnum.GOOGLE, query);
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.GOOGLE))
    @Get("google/callback")
    @ApiResponse({
        description: "Redirects to the frontend with the JWT token",
        status: HttpStatus.PERMANENT_REDIRECT,
    })
    @ApiNotFoundResponse({
        description: "OAuth2 is not enabled for Google",
    })

    /**
     * The `googleCallback` function handles the callback from Google OAuth,
     * retrieves user data, and then logs in the user and redirects them.
     * @param {CallbackQueryDto} cbQuery - The `cbQuery` parameter is of type
     * `CallbackQueryDto`. It is used to retrieve the callback query data from the
     * request. It likely contains information such as the user's ID, message ID,
     * and data associated with the callback query.
     * @param {FastifyReply} res - The `res` parameter is the response object that
     * is used to send the response back to the client. It is of type
     * `FastifyReply`, which is a response object provided by the Fastify
     * framework.
     * @returns a Promise that resolves to a FastifyReply object.
     */
    public async googleCallback(
        @Query() cbQuery: CallbackQueryDto,
        @Req() req: FastifyRequest,
        @Res() res: FastifyReply,
    ): Promise<FastifyReply> {
        const provider = OAuthProvidersEnum.GOOGLE;
        this.checkState(req, res, provider, cbQuery.state);
        const { name, email, tokens } =
            await this.oauth2Service.getUserData<IGoogleUser>(
                provider,
                cbQuery,
            );
        return this.loginAndRedirect(req, res, provider, email, name, tokens);
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.FACEBOOK))
    @Get("facebook")
    @ApiResponse({
        description: "Redirects to Facebook OAuth2 login page",
        status: HttpStatus.TEMPORARY_REDIRECT,
    })
    @ApiNotFoundResponse({
        description: "OAuth2 is not enabled for Facebook",
    })

    /**
     * The function redirects the user to the Facebook OAuth provider.
     * @param {FastifyReply} res - The `res` parameter is an object that
     * represents the HTTP response. It is typically used to send the response
     * back to the client. In this case, it is of type `FastifyReply`, which is a
     * response object specific to the Fastify framework.
     * @returns the result of the `startRedirect` method with the `res` parameter
     * and the `OAuthProvidersEnum.FACEBOOK` argument.
     */
    public facebook(
        @Query() query: LoginStartQuery,
        @Res() res: FastifyReply,
    ): FastifyReply {
        return this.startRedirect(res, OAuthProvidersEnum.FACEBOOK, query);
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.FACEBOOK))
    @Get("facebook/callback")
    @ApiResponse({
        description: "Redirects to the frontend with the JWT token",
        status: HttpStatus.PERMANENT_REDIRECT,
    })
    @ApiNotFoundResponse({
        description: "OAuth2 is not enabled for Facebook",
    })

    /**
     * The `facebookCallback` function handles the callback from Facebook OAuth,
     * retrieves user data, and then logs in the user and redirects them.
     * @param {CallbackQueryDto} cbQuery - The `cbQuery` parameter is of type
     * `CallbackQueryDto` and it represents the callback query received from
     * Facebook after the user has authorized the application.
     * @param {FastifyReply} res - The `res` parameter is an object that
     * represents the response object in Fastify. It is used to send the response
     * back to the client.
     * @returns a Promise that resolves to a FastifyReply object.
     */
    public async facebookCallback(
        @Query() cbQuery: CallbackQueryDto,
        @Req() req: FastifyRequest,
        @Res() res: FastifyReply,
    ): Promise<FastifyReply> {
        const provider = OAuthProvidersEnum.FACEBOOK;
        this.checkState(req, res, provider, cbQuery.state);
        const { name, email, tokens } =
            await this.oauth2Service.getUserData<IFacebookUser>(
                provider,
                cbQuery,
            );
        return this.loginAndRedirect(req, res, provider, email, name, tokens);
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.APPLE))
    @Get("apple")
    @ApiResponse({
        description: "Redirects to the Sign in with Apple page",
        status: HttpStatus.TEMPORARY_REDIRECT,
    })
    @ApiNotFoundResponse({
        description: "Sign in with Apple is not configured",
    })
    /** Sign in with Apple (required on the App Store next to Google and GitHub). */
    public appleLogin(
        @Query() query: LoginStartQuery,
        @Res() res: FastifyReply,
    ): FastifyReply {
        return this.startRedirect(res, OAuthProvidersEnum.APPLE, query);
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.APPLE))
    @Post("apple/callback")
    @ApiResponse({
        description:
            "Apple posts the code here (form_post); redirects like the others",
        status: HttpStatus.FOUND,
    })
    /**
     * Apple posts the code (application/x-www-form-urlencoded): the Fastify
     * adapter of NestJS parses these forms, no extra plugin.
     */
    public async appleCallback(
        @Body() body: AppleCallbackBody,
        @Req() req: FastifyRequest,
        @Res() res: FastifyReply,
    ): Promise<FastifyReply> {
        const provider = OAuthProvidersEnum.APPLE;
        this.checkState(req, res, provider, String(body?.state ?? ""));
        let identity: Awaited<ReturnType<AppleSignIn["identify"]>>;
        try {
            identity = await this.apple.identify(body ?? {});
        } catch (error) {
            this.logger.warn(
                `Sign in with Apple failed: ${error instanceof Error ? error.message : String(error)}`,
            );
            throw new UnauthorizedException("Sign in with Apple failed");
        }
        return this.loginAndRedirect(
            req,
            res,
            provider,
            identity.email,
            identity.name,
            identity.tokens,
        );
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.GITHUB))
    @Get("github")
    @ApiResponse({
        description: "Redirects to GitHub OAuth2 login page",
        status: HttpStatus.TEMPORARY_REDIRECT,
    })
    @ApiNotFoundResponse({
        description: "OAuth2 is not enabled for GitHub",
    })

    /**
     * The function redirects the user to the GitHub OAuth provider.
     * @param {FastifyReply} res - The `res` parameter is an object representing
     * the response that will be sent back to the client. It is of type
     * `FastifyReply`, which is a class provided by the Fastify framework for
     * handling HTTP responses.
     * @returns the result of the `startRedirect` method with the `res` and
     * `OAuthProvidersEnum.GITHUB` parameters.
     */
    public github(
        @Query() query: LoginStartQuery,
        @Res() res: FastifyReply,
    ): FastifyReply {
        return this.startRedirect(res, OAuthProvidersEnum.GITHUB, query);
    }

    @Public()
    @UseGuards(OAuthFlagGuard(OAuthProvidersEnum.GITHUB))
    @Get("github/callback")
    @ApiResponse({
        description: "Redirects to the frontend with the JWT token",
        status: HttpStatus.PERMANENT_REDIRECT,
    })
    @ApiNotFoundResponse({
        description: "OAuth2 is not enabled for GitHub",
    })

    /**
     * The `githubCallback` function handles the callback from GitHub OAuth
     * authentication, retrieves user data, and then logs in the user and
     * redirects them.
     * @param {CallbackQueryDto} cbQuery - The `cbQuery` parameter is of type
     * `CallbackQueryDto`. It represents the callback query received from the
     * user. It contains information such as the query ID, the user who sent the
     * query, and the data associated with the query.
     * @param {FastifyReply} res - The `res` parameter is the response object that
     * is used to send the response back to the client. It is of type
     * `FastifyReply`, which is a response object provided by the Fastify
     * framework.
     * @returns a Promise that resolves to a FastifyReply object.
     */
    public async githubCallback(
        @Query() cbQuery: CallbackQueryDto,
        @Req() req: FastifyRequest,
        @Res() res: FastifyReply,
    ): Promise<FastifyReply> {
        const provider = OAuthProvidersEnum.GITHUB;
        this.checkState(req, res, provider, cbQuery.state);
        const { name, email, tokens } =
            await this.oauth2Service.getUserData<IGitHubUser>(
                provider,
                cbQuery,
            );
        return this.loginAndRedirect(req, res, provider, email, name, tokens);
    }

    /**
     * The function starts a redirect by setting the response status to temporary
     * redirect and redirecting to the authorization URL for the specified OAuth
     * provider.
     * @param {FastifyReply} res - The `res` parameter is an instance of the
     * `FastifyReply` class, which represents the response object in Fastify. It
     * is used to send the response back to the client.
     * @param {OAuthProvidersEnum} provider - The `provider` parameter is an enum
     * value that represents the OAuth provider for which you want to generate the
     * authorization URL.
     * @returns a FastifyReply object.
     */
    private startRedirect(
        res: FastifyReply,
        provider: OAuthProvidersEnum,
        query: LoginStartQuery = {},
    ): FastifyReply {
        if (query.client === "app") {
            // the app proves at the exchange that it started this login
            if (
                !isCodeChallenge(query.code_challenge) ||
                (query.code_challenge_method ?? "S256") !== "S256"
            ) {
                throw new BadRequestException(
                    "The app must send an S256 code_challenge",
                );
            }
            res.setCookie(Oauth2Controller.APP_COOKIE, query.code_challenge, {
                httpOnly: true,
                sameSite: this.cookieSameSite(provider),
                secure: !this.testing,
                signed: true,
                path: Oauth2Controller.statePath(provider),
                maxAge: Oauth2Controller.STATE_TTL_SECONDS,
            });
        }
        // A new random state per login, bound to this browser by a signed cookie.
        const state = randomBytes(32).toString("base64url");
        res.setCookie(Oauth2Controller.STATE_COOKIE, state, {
            httpOnly: true,
            sameSite: this.cookieSameSite(provider),
            secure: !this.testing,
            signed: true,
            path: Oauth2Controller.statePath(provider),
            maxAge: Oauth2Controller.STATE_TTL_SECONDS,
        });
        return res
            .status(HttpStatus.TEMPORARY_REDIRECT)
            .redirect(
                provider === OAuthProvidersEnum.APPLE
                    ? this.apple.authorizationUrl(state)
                    : this.oauth2Service.getAuthorizationUrl(provider, state),
            );
    }

    /**
     * Apple posts its callback from appleid.apple.com (form_post): a cross-site
     * POST, which does not carry SameSite=Lax cookies. Its login cookies are
     * SameSite=None (Secure), the others stay Lax.
     */
    private cookieSameSite(provider: OAuthProvidersEnum): "lax" | "none" {
        return provider === OAuthProvidersEnum.APPLE && !this.testing
            ? "none"
            : "lax";
    }

    private static statePath(provider: OAuthProvidersEnum): string {
        return `/api/auth/ext/${provider}/callback`;
    }

    /**
     * Accepts the callback only if its state equals the signed cookie set by
     * startRedirect in the same browser. The cookie is cleared: a state works once.
     */
    private checkState(
        req: FastifyRequest,
        res: FastifyReply,
        provider: OAuthProvidersEnum,
        state: string,
    ): void {
        const raw = req.cookies?.[Oauth2Controller.STATE_COOKIE];
        res.clearCookie(Oauth2Controller.STATE_COOKIE, {
            path: Oauth2Controller.statePath(provider),
        });
        const cookie = raw
            ? req.unsignCookie(raw)
            : { valid: false, value: null };
        if (!cookie.valid || !safeEqual(cookie.value, state)) {
            throw new UnauthorizedException("Invalid OAuth state");
        }
    }

    /**
     * The function logs in a user with OAuth credentials and redirects them to a
     * specified URL with access and refresh tokens.
     * @param {FastifyReply} res - The `res` parameter is the response object from
     * the Fastify server. It is used to send the response back to the client.
     * @param {OAuthProvidersEnum} provider - The `provider` parameter is an enum
     * that represents the OAuth provider being used for authentication. It could
     * be one of the following values:
     * @param {string} email - The `email` parameter is a string that represents
     * the user's email address.
     * @param {string} name - The `name` parameter is a string that represents the
     * name of the user.
     * @param {IAuthResponseTokensInterface} tokens - The `tokens` parameter is an
     * object that contains the access token and refresh token obtained from the
     * OAuth provider. It has the following structure:
     * @returns a FastifyReply object.
     */
    private async loginAndRedirect(
        req: FastifyRequest,
        res: FastifyReply,
        provider: OAuthProvidersEnum,
        email: string,
        name: string,
        tokens: IAuthResponseTokensInterface,
    ): Promise<FastifyReply> {
        const [, refreshToken] = await this.oauth2Service.login(
            provider,
            email,
            name,
            tokens,
        );
        const challenge = this.appChallenge(req, res, provider);
        if (challenge) {
            // Mobile app: the system browser does not share its cookies with the
            // app, which gets a one-time code through an App / Universal Link.
            const code = newExchangeCode();
            await this.appExchanges.put(code, {
                refreshToken,
                challenge,
                expiresAt: Date.now() + APP_EXCHANGE_TTL_MS,
            });
            const target = new URL(this.appRedirect);
            target.searchParams.set("code", code);
            return res.status(HttpStatus.FOUND).redirect(target.toString());
        }
        // No token in the URL: the refresh token goes in the httpOnly cookie, and the
        // frontend /oauth page gets an access token from /api/auth/refresh-access.
        return setRefreshCookie(
            res,
            {
                name: this.cookieName,
                maxAge: this.refreshTime,
                secure: !this.testing,
            },
            refreshToken,
        )
            .status(HttpStatus.FOUND)
            .redirect(`${this.url}/oauth`);
    }

    /** Challenge of an app login (signed cookie set at the start), cleared. */
    private appChallenge(
        req: FastifyRequest,
        res: FastifyReply,
        provider: OAuthProvidersEnum,
    ): string | null {
        const raw = req.cookies?.[Oauth2Controller.APP_COOKIE];
        if (!raw) return null;
        res.clearCookie(Oauth2Controller.APP_COOKIE, {
            path: Oauth2Controller.statePath(provider),
        });
        const cookie = req.unsignCookie(raw);
        return cookie.valid && isCodeChallenge(cookie.value)
            ? cookie.value
            : null;
    }

    @Public()
    @Post("exchange")
    @ApiResponse({
        description:
            "Mobile app: exchanges the one-time code of an OAuth login for the refresh cookie",
        status: HttpStatus.NO_CONTENT,
    })

    /**
     * Mobile app, end of an OAuth login: the code received through the App /
     * Universal Link and the PKCE verifier give the refresh cookie (in the
     * app's cookie store); the app then calls /api/auth/refresh-access like
     * the web /oauth page. A code works once, for 60 seconds.
     */
    public async exchange(
        @Body() body: { code?: unknown; code_verifier?: unknown },
        @Res() res: FastifyReply,
    ): Promise<FastifyReply> {
        const { code, code_verifier: verifier } = body ?? {};
        if (
            typeof code !== "string" ||
            code.length > 128 ||
            !isCodeVerifier(verifier)
        ) {
            throw new BadRequestException(
                "code and code_verifier are required",
            );
        }
        const refreshToken = await redeem(this.appExchanges, code, verifier);
        if (!refreshToken) {
            throw new UnauthorizedException("Invalid or expired code");
        }
        return setRefreshCookie(
            res,
            {
                name: this.cookieName,
                maxAge: this.refreshTime,
                secure: !this.testing,
            },
            refreshToken,
        )
            .status(HttpStatus.NO_CONTENT)
            .send();
    }
}
