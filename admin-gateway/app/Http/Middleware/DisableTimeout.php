<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class DisableTimeout
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure(\Illuminate\Http\Request): (\Illuminate\Http\Response|\Illuminate\Http\RedirectResponse)  $next
     * @return \Illuminate\Http\Response|\Illuminate\Http\RedirectResponse
     */
    public function handle(Request $request, Closure $next)
    {
        // Disable timeout for this request
        @set_time_limit(0);
        @ini_set('max_execution_time', 0);
        @ini_set('memory_limit', '1024M');
        @ini_set('max_input_time', 0);
        
        if (function_exists('ignore_user_abort')) {
            @ignore_user_abort(true);
        }

        return $next($request);
    }
}
