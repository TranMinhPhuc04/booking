<?php
// app/Http/Controllers/Api/ConsentFormController.ph
namespace App\Http\Controllers\Api\Dog;


use App\Http\Controllers\Controller;
use App\Models\Dog;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class DogController extends Controller
{
    // GET /api/dogs
public function index(Request $request)
{
    // 1. Validate query param
    $request->validate([
        'user_id' => ['sometimes', 'uuid'],
        'type' => ['sometimes', 'string', 'max:255'], // Thêm validate cho type
    ]);

    // 2. Build query
    $query = Dog::orderBy('position');

    if ($request->filled('user_id')) {
        $query->where('user_id', $request->user_id);
    }

    if ($request->filled('type')) {
        $query->where('type', $request->type); // Thêm điều kiện lọc theo type
    }

    // 3. Execute
    $dogs = $query->get();

    return response()->json($dogs, Response::HTTP_OK);
}

    // POST /api/dogs
    public function store(Request $request)
    {
        $data = $request->validate([
            'user_id'  => ['required', 'uuid'],
            'name'     => ['required', 'string', 'max:255'],
            'position' => ['sometimes', 'integer', 'min:0'],
    'type'     => ['sometimes', 'string', 'max:255'], 
        ]);

        $dog = Dog::create($data);
        return response()->json($dog, Response::HTTP_CREATED);
    }

    // GET /api/dogs/{dog}
    public function show(Dog $dog)
    {
        return response()->json($dog, Response::HTTP_OK);
    }

    // PUT/PATCH /api/dogs/{dog}
    public function update(Request $request, Dog $dog)
    {
        $data = $request->validate([
            'user_id'  => ['sometimes', 'uuid'],
            'name'     => ['sometimes', 'string', 'max:255'],
            'position' => ['sometimes', 'integer', 'min:0'],
    'type'     => ['sometimes', 'string', 'max:255'], 
        ]);

        $dog->update($data);
        return response()->json($dog, Response::HTTP_OK);
    }

    // DELETE /api/dogs/{dog}
    public function destroy(Dog $dog)
    {
        $dog->delete();
        return response()->json(null, Response::HTTP_NO_CONTENT);
    }
}
