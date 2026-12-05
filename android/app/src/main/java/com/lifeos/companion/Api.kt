package com.lifeos.companion
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.*
import okhttp3.OkHttpClient

data class DeviceRequest(val name:String,val device_key:String)
data class DeviceResponse(val device_id:Long)
data class StepSnapshot(val source:String,val date:String,val steps:Int,val recorded_at:String)
data class SyncRequest(val device_id:Long,val records:List<StepSnapshot>)
data class SyncResponse(val synced:Int)
interface Api {
 @POST("api/devices") suspend fun register(@Body request:DeviceRequest):DeviceResponse
 @POST("api/activity/sync") suspend fun sync(@Body request:SyncRequest):SyncResponse
 @GET("api/activity/status") suspend fun status():Map<String,Any>
 companion object {
  fun create(store:SecureStore):Api {
   val token=requireNotNull(store.token()) { "Connect your account first" }
   val client=OkHttpClient.Builder().addInterceptor { chain -> chain.proceed(chain.request().newBuilder().header("Authorization","Bearer $token").header("Accept","application/json").build()) }.build()
   return Retrofit.Builder().baseUrl(requireNotNull(store.base())).client(client).addConverterFactory(GsonConverterFactory.create()).build().create(Api::class.java)
  }
 }
}
