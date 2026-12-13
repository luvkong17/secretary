/**
 * 연둥 님의 비서실 · 구글 캘린더 연결
 * 내 구글 캘린더 일정을 비서실 화면으로 보내 주는 작은 창구예요.
 * 배포: 배포 → 새 배포 → 유형 '웹 앱' → 실행: 나 → 액세스 권한: 모든 사용자 → 배포
 * 받은 웹 앱 주소(…/exec)를 비서실 ⚙️ 설정 → 구글 캘린더에 붙여넣으면 돼요.
 * 주소는 다른 사람에게 알려주지 마세요. 주소를 아는 사람은 일정을 볼 수 있어요.
 */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var tz = Session.getScriptTimeZone();
  var from = p.from ? new Date(p.from + 'T00:00:00') : new Date();
  from.setHours(0, 0, 0, 0);
  var days = Math.min(Math.max(parseInt(p.days || '60', 10) || 60, 1), 120);
  var to = new Date(from.getTime() + days * 86400000);
  var fmt = function (d) { return Utilities.formatDate(d, tz, "yyyy-MM-dd'T'HH:mm"); };
  var out = [];
  CalendarApp.getAllCalendars().forEach(function (cal) {
    if (cal.isHidden() || !cal.isSelected()) return;      // 캘린더 앱에서 체크해 둔 캘린더만
    cal.getEvents(from, to).forEach(function (ev) {
      var allDay = ev.isAllDayEvent();
      out.push({
        id: ev.getId() + '_' + ev.getStartTime().getTime(),
        title: ev.getTitle() || '(제목 없음)',
        allDay: allDay,
        start: fmt(allDay ? ev.getAllDayStartDate() : ev.getStartTime()),
        end: fmt(allDay ? ev.getAllDayEndDate() : ev.getEndTime()),
        location: ev.getLocation() || '',
        calendar: cal.getName(),
        color: cal.getColor()
      });
    });
  });
  out.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  return ContentService.createTextOutput(JSON.stringify({ ok: true, tz: tz, events: out, updated: new Date().toISOString() }))
    .setMimeType(ContentService.MimeType.JSON);
}
