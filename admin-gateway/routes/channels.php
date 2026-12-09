<?php

use Illuminate\Support\Facades\Broadcast;
use App\Events\UserEvent;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});


Route::get('/test-broadcast', function () {
    broadcast(new UserEvent('Nội dung thông báo'));
    return 'Sự kiện đã được gửi!';
});
