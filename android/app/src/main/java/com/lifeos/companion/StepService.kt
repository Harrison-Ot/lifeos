package com.lifeos.companion
import android.app.*
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.*
import android.os.*
import java.time.*
class StepService:Service(),SensorEventListener {
 private lateinit var sensors:SensorManager
 override fun onCreate(){super.onCreate();sensors=getSystemService(SENSOR_SERVICE) as SensorManager}
 override fun onStartCommand(intent:Intent?,flags:Int,startId:Int):Int {
  if(android.os.Build.VERSION.SDK_INT>=29&&checkSelfPermission(android.Manifest.permission.ACTIVITY_RECOGNITION)!=android.content.pm.PackageManager.PERMISSION_GRANTED){stopSelf();return START_NOT_STICKY}
  val sensor=sensors.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
  if(sensor==null){getSharedPreferences("status",MODE_PRIVATE).edit().putString("status","No step sensor. Use a Health Connect data source.").apply();stopSelf();return START_NOT_STICKY}
  val manager=getSystemService(NotificationManager::class.java);manager.createNotificationChannel(NotificationChannel("steps","Walking tracker",NotificationManager.IMPORTANCE_LOW))
  val launch=PendingIntent.getActivity(this,0,Intent(this,MainActivity::class.java),PendingIntent.FLAG_IMMUTABLE)
  val notification=Notification.Builder(this,"steps").setSmallIcon(android.R.drawable.ic_menu_directions).setContentTitle("LifeOS activity tracking").setContentText("Step collection is active. Open LifeOS to stop.").setContentIntent(launch).setOngoing(true).build()
  if(Build.VERSION.SDK_INT>=34)startForeground(1,notification,ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH)else startForeground(1,notification)
  try{sensors.registerListener(this,sensor,SensorManager.SENSOR_DELAY_NORMAL)}catch(e:SecurityException){stopSelf();return START_NOT_STICKY}
  return START_STICKY
 }
 override fun onSensorChanged(event:SensorEvent){
  val prefs=getSharedPreferences("sensor",MODE_PRIVATE);val current=event.values[0].toLong();val boot=android.provider.Settings.Global.getInt(contentResolver,android.provider.Settings.Global.BOOT_COUNT,0);val previous=if(prefs.getInt("boot",-1)==boot&&prefs.contains("counter"))prefs.getLong("counter",0)else null
  val day=Instant.ofEpochMilli(System.currentTimeMillis()-(SystemClock.elapsedRealtimeNanos()-event.timestamp)/1000000).atZone(ZoneId.of("Africa/Nairobi")).toLocalDate().toString()
  val total=prefs.getLong("total-$day",0)+StepCounter.delta(previous,current)
  prefs.edit().putLong("counter",current).putInt("boot",boot).putLong("total-$day",total).commit();StepQueue(this).enqueue("step-sensor",day,total.toInt())
 }
 override fun onAccuracyChanged(sensor:Sensor?,accuracy:Int){}
 override fun onDestroy(){sensors.unregisterListener(this);super.onDestroy()}
 override fun onBind(intent:Intent?)=null
}
