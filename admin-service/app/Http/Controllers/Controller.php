<?php

namespace App\Http\Controllers;

/**
 * @OA\Info(

 *     title="Therapist  Service API",
 *     version="1.0.0",
 *     description="API documentation for the Therapist  Service."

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
