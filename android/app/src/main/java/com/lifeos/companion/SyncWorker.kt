package com.lifeos.companion
import android.content.Context
import androidx.work.*
import retrofit2.HttpException
import java.util.UUID
import java.time.Instant
import java.util.concurrent.TimeUnit
class SyncWorker(context:Context,params:WorkerParameters):CoroutineWorker(context,params) {
 override suspend fun doWork():Result {
  val store=SecureStore(applicationContext)
  if(store.token()==null)return Result.failure()
  val prefs=applicationContext.getSharedPreferences("status",Context.MODE_PRIVATE)
  return try {
   try { HealthReader(applicationContext).collect(background=true) }catch(e:SecurityException){prefs.edit().putString("status","Health permission revoked; sensor queue can still sync").apply()}
   val api=Api.create(store)
   var deviceId=prefs.getLong("device_id",0)
   if(deviceId==0L) {
    val key=prefs.getString("device_key",null)?:UUID.randomUUID().toString().also { prefs.edit().putString("device_key",it).commit() }
    deviceId=api.register(DeviceRequest(android.os.Build.MODEL,key)).device_id
    prefs.edit().putLong("device_id",deviceId).commit()
   }
   val queue=StepQueue(applicationContext);val records=queue.pending()
   if(records.isNotEmpty()) { api.sync(SyncRequest(deviceId,records));queue.acknowledge(records) } else api.status()
   prefs.edit().putString("last_sync",Instant.now().toString()).putString("status","Connected").apply()
   if(queue.pending().isNotEmpty())Result.retry() else Result.success()
  }catch(e:HttpException){
   if(e.code() in listOf(401,403)) { prefs.edit().putString("status","Connection revoked or expired. Reconnect in LifeOS.").apply();store.clear();Result.failure() }
   else if(e.code()==422) { prefs.edit().putString("status","Sync data rejected. Review device clock and reconnect.").apply();Result.failure() }
   else Result.retry()
  }catch(e:Exception){prefs.edit().putString("status","Offline; steps are queued securely on this phone").apply();Result.retry()}
 }
 companion object {
  fun schedule(context:Context){val request=PeriodicWorkRequestBuilder<SyncWorker>(15,TimeUnit.MINUTES).setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).setBackoffCriteria(BackoffPolicy.EXPONENTIAL,30,TimeUnit.SECONDS).build();WorkManager.getInstance(context).enqueueUniquePeriodicWork("lifeos-sync",ExistingPeriodicWorkPolicy.UPDATE,request)}
  fun now(context:Context){WorkManager.getInstance(context).enqueueUniqueWork("lifeos-manual-sync",ExistingWorkPolicy.KEEP,OneTimeWorkRequestBuilder<SyncWorker>().setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build())}
 }
}
