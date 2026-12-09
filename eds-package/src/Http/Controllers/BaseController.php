<?php

namespace Eds\EdsPackage\Http\Controllers;

use App\Http\Controllers\Controller;

class BaseController extends Controller
{
    //
    public function response($data)
    {
        if(isset($data['error'])) {
            if($data['status_code'] == 403){
                $data['details'] = 'You are not authorized to access this resource';
            }
            return response()->json($data, $data['status_code']);
        }else{
            return response()->json(['data' => $data]);
        }
    }
}