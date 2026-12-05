package com.lifeos.companion
// A reboot lowers the monotonic sensor counter; never subtract or import old boot counts.
object StepCounter {
 fun delta(previous:Long?,current:Long):Long = if(previous==null||current<previous)0 else current-previous
}
