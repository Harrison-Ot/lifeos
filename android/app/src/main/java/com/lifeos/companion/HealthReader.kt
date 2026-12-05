package com.lifeos.companion
import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import java.time.ZoneId
import java.time.LocalDate
class HealthReader(private val context:Context) {
 fun available() = HealthConnectClient.getSdkStatus(context)==HealthConnectClient.SDK_AVAILABLE
 suspend fun collect(background:Boolean=false): Int {
  if(!available())return 0
  val client=HealthConnectClient.getOrCreate(context)
  val granted=client.permissionController.getGrantedPermissions()
  if(HealthPermission.getReadPermission(StepsRecord::class) !in granted)return 0
  if(background && HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND !in granted)return 0
  val queue=StepQueue(context)
  var total=0
  for(i in 0L..7L) {
   val day=LocalDate.now(ZoneId.of("Africa/Nairobi")).minusDays(i)
   val start=day.atStartOfDay(ZoneId.of("Africa/Nairobi")).toInstant()
   val end=minOf(day.plusDays(1).atStartOfDay(ZoneId.of("Africa/Nairobi")).toInstant(),java.time.Instant.now())
   if(start>=end)continue
   val result=client.aggregate(AggregateRequest(metrics=setOf(StepsRecord.COUNT_TOTAL),timeRangeFilter=TimeRangeFilter.between(start,end)))
   val count=result[StepsRecord.COUNT_TOTAL]?.toInt()?:continue
   queue.enqueue("health-connect",day.toString(),count)
   if(i==0L)total=count
  }
  return total
 }
 fun backgroundSupported():Boolean = available()&&HealthConnectClient.getOrCreate(context).features.getFeatureStatus(HealthConnectFeatures.FEATURE_READ_HEALTH_DATA_IN_BACKGROUND)==HealthConnectFeatures.FEATURE_STATUS_AVAILABLE
}
