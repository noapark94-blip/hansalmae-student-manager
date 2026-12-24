import {test,expect} from '@playwright/test';
const signIn=async(page,email)=>{
  await page.goto('/');await page.getByLabel('체험할 계정').selectOption(email);
  await page.getByRole('button',{name:'가상 학원 들어가기'}).click();
  await expect(page.getByRole('heading',{name:'학원을 선택해 주세요'})).toBeVisible();
};
const enterA=page=>page.getByRole('button',{name:/가상 A학원.*학원 관리 열기/}).click();

test('owner manages roles and class assignments; academy switching clears old rows',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await signIn(page,'owner-a@example.test');await enterA(page);
  await expect(page.getByRole('heading',{name:'함께하는 선생님'})).toBeVisible();
  await expect(page.getByRole('row').filter({hasText:'teacher@example.test'})).toBeVisible();
  await page.screenshot({path:'test-results/staff-desktop.png',fullPage:true});
  const row=page.getByRole('row').filter({hasText:'teacher@example.test'});
  await row.getByLabel('A학원 강사 권한').selectOption('assistant');
  await row.getByRole('button',{name:'저장',exact:true}).click();
  await expect(row.getByLabel('A학원 강사 권한')).toHaveValue('assistant');
  await expect(page.getByText('직원 권한을 저장했어요.')).toBeVisible();
  await row.getByLabel('A학원 강사 권한').selectOption('teacher');
  await row.getByRole('button',{name:'저장',exact:true}).click();
  await expect(row.getByLabel('A학원 강사 권한')).toHaveValue('teacher');
  await row.getByRole('button',{name:'반 배정'}).click();
  await page.getByLabel('고등 수학 A',{exact:true}).check();
  await expect(page.getByLabel('고등 수학 A',{exact:true})).toBeChecked();
  await page.getByLabel('고등 수학 A',{exact:true}).uncheck();
  await expect(page.getByLabel('고등 수학 A',{exact:true})).not.toBeChecked();
  await page.getByLabel('중등 영어 A',{exact:true}).check();
  await expect(page.getByLabel('중등 영어 A',{exact:true})).toBeChecked();
  await page.getByRole('button',{name:'완료',exact:true}).click();
  await page.getByRole('button',{name:/학원 변경/}).click();
  await page.getByRole('button',{name:/가상 B학원.*학원 관리 열기/}).click();
  await expect(page.getByText('가상학생 다',{exact:true})).toBeVisible();
  await expect(page.getByText('teacher@example.test',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:/직원 초대/})).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('teacher sees assigned students and forbidden staff mutation fails in DB',async({page})=>{
  await signIn(page,'teacher@example.test');await enterA(page);
  await expect(page.getByText('가상학생 가',{exact:true})).toBeVisible();
  await expect(page.getByText('가상학생 나',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:/직원 관리/})).toHaveCount(0);
  const result=await page.evaluate(async()=>{
    const res=await fetch('/__local/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:sessionStorage.getItem('commercial-demo-user'),action:'set_staff_membership',params:{p_academy_id:'00000000-0000-4000-8000-000000000101',p_user_id:'00000000-0000-4000-8000-000000000005',p_role:'owner',p_active:true}})});
    return {status:res.status,body:await res.json()};
  });
  expect(result.status).toBe(400);expect(result.body.code).toBe('42501');
});

test('invite link survives refresh, matching account accepts, duplicate fails',async({page})=>{
  await signIn(page,'owner-a@example.test');await enterA(page);
  await page.getByRole('button',{name:'＋ 직원 초대'}).click();
  const modal=page.getByRole('dialog');
  await modal.getByLabel('이름',{exact:true}).fill('새 가상 선생님');
  await modal.getByLabel('이메일',{exact:true}).fill('new-staff@example.test');
  await modal.getByRole('button',{name:'초대 링크 만들기'}).click();
  const input=page.getByLabel('초대 링크',{exact:true});await expect(input).toBeVisible();
  const link=await input.inputValue();expect(link).toContain('#invite=');
  await expect(page.getByText('초대 대기',{exact:true}).last()).toBeVisible();
  await page.getByRole('button',{name:'계정 바꾸기'}).click();
  await page.getByLabel('체험할 계정').selectOption('new-staff@example.test');
  await page.getByRole('button',{name:'가상 학원 들어가기'}).click();
  await page.goto(link);await page.getByRole('button',{name:'초대 수락',exact:true}).click();
  await expect(page.getByRole('heading',{name:'학원을 선택해 주세요'})).toBeVisible();
  await enterA(page);await expect(page.getByRole('heading',{name:'학생 명단',exact:true})).toBeVisible();
  await page.goto(link);await page.getByRole('button',{name:'초대 수락',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('만료');
});

test('mobile layout stays within viewport and staff actions remain reachable',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await signIn(page,'owner-a@example.test');await enterA(page);
  await expect(page.getByRole('button',{name:'＋ 직원 초대'})).toBeVisible();
  await expect(page.getByRole('row').filter({hasText:'teacher@example.test'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect((await page.getByLabel('A학원 강사 권한').boundingBox()).width).toBeGreaterThan(100);
  await page.screenshot({path:'test-results/staff-mobile.png',fullPage:true});
});
