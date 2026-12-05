<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class StepController extends Controller
{
    public function index(\Illuminate\Http\Request $request): \Inertia\Response
    {
        $today=now()->timezone($request->user()->timezone)->toDateString();
        return \Inertia\Inertia::render('Fitness',[
            'today'=>$today,'goal'=>$request->user()->step_goal,
            'history'=>\Illuminate\Support\Facades\DB::table('daily_steps')->where('user_id',$request->user()->id)->where('date','>=',now()->subDays(365)->toDateString())->orderByDesc('date')->get(['date','steps']),
        ]);
    }

    public function store(\Illuminate\Http\Request $request): \Illuminate\Http\RedirectResponse
    {
        $data=$request->validate(['date'=>'required|date_format:Y-m-d|before_or_equal:'.now()->timezone($request->user()->timezone)->toDateString(),'steps'=>'required|integer|min:0|max:200000']);
        \Illuminate\Support\Facades\DB::transaction(function()use($request,$data){
            \Illuminate\Support\Facades\DB::table('users')->where('id',$request->user()->id)->lockForUpdate()->first();
            $query=\Illuminate\Support\Facades\DB::table('daily_steps')->where('user_id',$request->user()->id)->where('date',$data['date']);
            if($query->exists()){$query->update(['steps'=>$data['steps'],'updated_at'=>now()]);}
            else{\Illuminate\Support\Facades\DB::table('daily_steps')->insert([...$data,'user_id'=>$request->user()->id,'created_at'=>now(),'updated_at'=>now()]);}
        });
        return back()->with('success','Daily steps saved.');
    }

    public function destroy(\Illuminate\Http\Request $request,string $date): \Illuminate\Http\RedirectResponse
    {
        $request->validate(['confirmation'=>'required|in:DELETE']);
        \Illuminate\Support\Facades\DB::table('daily_steps')->where('user_id',$request->user()->id)->where('date',$date)->delete();
        return back()->with('success','Step record deleted.');
    }
}
