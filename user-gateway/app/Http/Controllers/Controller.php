<?php

namespace App\Http\Controllers;

/**
 * @OA\Info(
 *     title="User Service API",
 *     version="1.0.0",
 *     description="API documentation for the User Service."
 * ),
 * @OA\SecurityScheme(
 *     securityScheme="bearerAuth",
 *     type="http",
 *     scheme="bearer",
 *     bearerFormat="JWT",
 *     in="header",
 *     name="Authorization"
 * )
 */
abstract class Controller
{
    //
}
