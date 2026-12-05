package com.lifeos.companion
import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.graphics.Color
import android.widget.*
import android.text.InputType
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.lifecycle.lifecycleScope
import androidx.work.WorkManager
import kotlinx.coroutines.launch
class MainActivity:ComponentActivity() {
 private lateinit var status:TextView
 private val healthPermissions=registerForActivityResult(PermissionController.createRequestPermissionResultContract()){refresh()}
 private val sensorPermissions=registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()){granted->if(Build.VERSION.SDK_INT<29||granted[Manifest.permission.ACTIVITY_RECOGNITION]==true)startSensor()else show("Activity permission is required for sensor tracking.")}
 override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState)
  val scroll=ScrollView(this);val box=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(48,64,48,40);setBackgroundColor(Color.rgb(245,248,250))};scroll.addView(box);setContentView(scroll)
  fun text(s:String,size:Float=16f)=TextView(this).apply{text=s;textSize=size;setTextColor(Color.rgb(2,48,72));setPadding(0,10,0,20);box.addView(this)}
  text("LifeOS",34f);text("A little movement, every day.",22f);text("Connect your private workspace. Step tracking depends on device support and permissions. You can stop or revoke access at any time.",14f)
  val address=EditText(this).apply{hint="https://your-lifeos.example";inputType=InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI;setText(SecureStore(this@MainActivity).base());box.addView(this)}
  val token=EditText(this).apply{hint="Companion token from LifeOS settings";inputType=InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD;box.addView(this)}
  fun button(title:String,action:()->Unit){box.addView(Button(this).apply{text=title;setOnClickListener{action()}})}
  button("Connect account") { try {val base=address.text.toString().trim();val uri=java.net.URI(base);require(uri.scheme=="https"&&!uri.host.isNullOrBlank()&&uri.userInfo==null);require(token.text.isNotBlank());SecureStore(this).save(base,token.text.toString().trim());getSharedPreferences("status",MODE_PRIVATE).edit().remove("device_id").remove("device_key").commit();token.text.clear();SyncWorker.schedule(this);SyncWorker.now(this);show("Connection saved. Synchronization queued.")}catch(e:Exception){show("Enter a valid HTTPS address and companion token.")} }
  button("Grant Health Connect permissions") {val reader=HealthReader(this);if(!reader.available())show("Health Connect is unavailable. Install/update it or use the step sensor.")else{val permissions=mutableSetOf(HealthPermission.getReadPermission(StepsRecord::class));if(reader.backgroundSupported())permissions.add(HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND);healthPermissions.launch(permissions)}}
  button("Start step sensor tracking") {val permissions=mutableListOf<String>();if(Build.VERSION.SDK_INT>=29)permissions.add(Manifest.permission.ACTIVITY_RECOGNITION);if(Build.VERSION.SDK_INT>=33)permissions.add(Manifest.permission.POST_NOTIFICATIONS);if(permissions.isEmpty())startSensor()else sensorPermissions.launch(permissions.toTypedArray())}
  button("Stop sensor tracking") {stopService(Intent(this,StepService::class.java));getSharedPreferences("sensor",MODE_PRIVATE).edit().remove("counter").commit();show("Sensor collection stopped. Background Health Connect sync remains enabled.")}
  button("Sync now") {lifecycleScope.launch{try{val count=HealthReader(this@MainActivity).collect();show("$count steps today in Health Connect. Sync queued.");SyncWorker.now(this@MainActivity)}catch(e:Exception){show("Health permission unavailable. Existing offline data will still sync.");SyncWorker.now(this@MainActivity)}}}
  button("Refresh connection status") {refresh()}
  button("Disconnect and clear local activity") {stopService(Intent(this,StepService::class.java));WorkManager.getInstance(this).cancelAllWork();SecureStore(this).clear();StepQueue(this).clear();getSharedPreferences("status",MODE_PRIVATE).edit().clear().commit();getSharedPreferences("sensor",MODE_PRIVATE).edit().clear().commit();show("Local data cleared. Revoke this device in the website to invalidate its token.")}
  status=text("Ready",14f)
  button("Privacy & limitations") {startActivity(Intent(this,PrivacyActivity::class.java))};refresh()
 }
 private fun startSensor(){try{startForegroundService(Intent(this,StepService::class.java));SyncWorker.schedule(this);show("Sensor requested. Android may pause or stop tracking; keep the foreground notification enabled.")}catch(e:Exception){show("Unable to start tracking. Check activity permissions and device support.")}}
 private fun show(message:String){if(::status.isInitialized)status.text=message}
 private fun refresh(){val p=getSharedPreferences("status",MODE_PRIVATE);show("${p.getString("status","Not connected")}\nLast synchronization: ${p.getString("last_sync","Never")}\nPending day snapshots: ${StepQueue(this).pending().size}")}
}
