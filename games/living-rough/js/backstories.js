/** "How you got here": 56 starting stories. Each sets starting money, items, a keepsake, contacts (rel) and, by omission, which documents are missing.
 * items: keys from ITEMS. Having 'id' skips the ID step of the Way Out; having 'birthcert' shortens it; neither means starting from scratch. */
const B=(id,name,group,money,items,keep,line,rel)=>({id,name,group,money,items:['keepsake',...items],keep,line,rel:rel||{}});

const LIST=[
  // ---- Housing ----
  B('eviction','Eviction','Housing',22,['birthcert','hoodie','water'],'the spare key to the flat. It opens nothing now','The landlord sold the building. Sixty days\' notice, then thirty, then new locks.'),
  B('renoviction','Renovation notice','Housing',18,['birthcert','hoodie','water'],'the brass number 4 from your old door','The building was "renovated". Same walls, new paint, double the rent. Everyone on your floor got the same letter.'),
  B('rentrise','Rent went up','Housing',25,['birthcert','coat','phone'],'a fridge magnet from the corner shop','Fourteen percent, then nine, then eleven. Your pay went up once. The maths was never going to work.'),
  B('landlorddied','The landlord died','Housing',14,['birthcert','hoodie','blanket'],'a recipe card in her handwriting','Mrs. Petrakis rented to you for nine years on a handshake. Her son sold the house before the funeral flowers wilted.'),
  B('condemned','Building condemned','Housing',20,['hoodie','water'],'a mug that survived','Black mould, then a sagging ceiling, then an inspector with a red sticker. Two hours to collect what you could carry. Your papers stayed behind.'),
  B('holidaylets','Turned into holiday lets','Housing',16,['birthcert','hoodie'],'your old keys, on a carabiner','The block went to short-term rentals one flat at a time. Yours was the last. The new guests arrive with wheeled suitcases.'),
  B('sofa','Sofa-surfing ran out','Housing',9,['hygienekit','hoodie','phone'],'a spare toothbrush you always carry','Six friends, eleven sofas, nineteen months. Nobody asked you to leave. You could always see when it was time.'),
  B('roommate','Roommate left owing rent','Housing',11,['birthcert','hoodie'],'a cutting from the window plant, in a jar','He moved out on a Tuesday with the deposit and two months\' rent he said he had paid. Yours was the only name on the lease.'),
  B('notonlease','Name not on the lease','Housing',30,['birthcert','coat','phone'],'a ring you have not decided what to do with','Eight years together, and the lease in his name. When it ended, the flat ended with it.'),
  B('motel','Long-stay motel','Housing',24,['hoodie','water','beans'],'the plastic key fob for Room 112','You lived in Room 112 for three years at the weekly rate. New owners, new rules: nightly rates only.'),
  B('van','The van gave out','Housing',6,['birthcert','sleepingbag','tarp'],'the van key, on a bottle opener','You lived in the van by choice for two years. The gearbox went on the ring road, and the tow cost more than the van.'),
  B('damp','Complained about the damp','Housing',13,['birthcert','hoodie','phone'],'a photo of the mould, kept as evidence for nobody','You reported the damp to the council. A month later the landlord found a reason not to renew.'),
  B('caravan','The caravan site was sold','Housing',20,['birthcert','coat','blanket'],'the little brass bell from the caravan door','You lived on the same caravan site for a decade. It was sold for houses you could never afford.'),
  // ---- Work & money ----
  B('jobloss','Job loss','Work & money',8,['phone','hoodie'],'your old work lanyard','The warehouse closed in March. The savings lasted until August. The phone still works; the contract does not.'),
  B('deactivated','Deactivated','Work & money',12,['phone','hoodie','water','backpack'],'your insulated delivery bag','Four years of deliveries. One morning the app said your account was deactivated, and there was nobody to ask why.'),
  B('cafe','The café closed','Work & money',35,['id','coat'],'the first banknote the café ever took','Seven years behind your own counter. A chain opened across the road, then the rent review came.'),
  B('injury','Hurt at work','Work & money',20,['id','medicine','hoodie'],'your old hi-vis vest','A pallet came off a forklift. The company said it was your fault. The claim is still "under review".'),
  B('seasonal','Seasonal work ended','Work & money',28,['birthcert','coat','sleepingbag'],'a pocketknife worn smooth','The orchard work finished in October like it always does. This year the winter job did not come.'),
  B('unpaid','Never got paid','Work & money',4,['birthcert','hoodie'],'a stack of handwritten timesheets','Three months on a building site, paid "next Friday". Then the contractor\'s phone stopped ringing.'),
  B('lineclosed','Line shut down','Work & money',26,['id','coat'],'a long-service pin','Twenty-two years on the bottling line. They replaced it with a machine and a man who watches the machine.'),
  B('licence','Lost your licence','Work & money',22,['id','medicine','coat'],'a road atlas full of your notes','A heart scare took your commercial licence. Driving was the only work you had ever done.'),
  B('bankrupt','Bankruptcy','Work & money',15,['id','coat','phone'],'your old business card','The business debts followed you home, and then they took the home.'),
  B('betting','Debts you could not cover','Work & money',3,['birthcert','hoodie'],'a coin from your first week without a bet','It started as something to do on night shifts. By the time you said it out loud, the rent money had been gone for months.'),
  B('student','Student, out of options','Work & money',10,['id','hoodie','phone','backpack'],'a library book that is now overdue','The grant ran out mid-term, and halls do not keep students who cannot pay. You still have the reading list.',{owen:10}),
  B('tour','The tour ended','Work & money',18,['harmonica','hoodie','backpack'],'a tin of guitar picks','The band split in a car park in another city. You got the bus home to a room you had sublet to someone else.'),
  B('fakejob','A job that was not there','Work & money',21,['id','coat','phone'],'the offer letter, very official','You moved across the country for a job offer. The address was an empty unit, and the "equipment deposit" was gone.'),
  B('pension','Pension does not cover it','Work & money',30,['id','coat','hat','medicine'],'your late husband\'s watch','Forty years of work and a pension that stopped covering the rent somewhere in the last three.'),
  // ---- Family & home ----
  B('family','Family breakdown','Family & home',15,['birthcert','coat'],'a photo, folded twice','There was a last argument. It was not louder than the others. It was only the last.'),
  B('divorce','Divorce','Family & home',34,['id','coat','phone'],'a child\'s drawing on hotel notepaper','The house sold, the money split, the lawyers paid. Half of not enough was nothing at all.'),
  B('widowed','Widowed','Family & home',19,['birthcert','coat'],'her reading glasses','The tenancy was in her name. Grief, then a letter about "succession rights" that said you had none.'),
  B('toldthem','Told them who you are','Family & home',14,['birthcert','hoodie','phone'],'a badge someone gave you at your first meetup','You told your family the truth about yourself. They told you to go. You are not sorry you said it.',{tasha:5}),
  B('carer','Carer, with no one left to care for','Family & home',17,['birthcert','coat','hat'],'your dad\'s flat cap','You looked after your dad for six years. When he died, the council flat went back to the council.'),
  B('overcrowded','Overcrowded out','Family & home',12,['birthcert','hoodie','water'],'a photo-booth strip of your nieces','Nine people in a two-bed. Someone had to go, and you were the one without kids.'),
  B('inheritance','The family house was sold','Family & home',40,['id','coat'],'your grandmother\'s front-door key','Grandma left the house to four grandchildren. Three of them wanted the money.'),
  B('abroad','Back from abroad','Family & home',32,['id','backpack','hoodie'],'a coin from a country you will not see again','You came home after six years working overseas. The flat was let, your friends had scattered, and the city had moved on without you.'),
  B('eighteen','Told to go at eighteen','Family & home',7,['hoodie'],'a mixtape your mum made you','Your stepdad said eighteen was old enough. Your mum did not argue, at least not where you could hear.'),
  // ---- Health ----
  B('medical','Medical debt','Health',12,['birthcert','medicine','hoodie'],'a hospital wristband you never cut off','The operation worked. The bills arrived for two years afterwards, and the flat went to pay the first of them.'),
  B('ward','Discharged from a ward','Health',8,['birthcert','medicine','hoodie'],'a smooth stone from the hospital garden','Three weeks on a mental health ward. The discharge plan said "housing referral made". Nobody had answered the referral.',{tasha:8}),
  B('illness','An illness that stayed','Health',23,['id','medicine','coat'],'a seven-day pill box','The fatigue never lifted. You lost the job, then the savings, then the flat, in that order.'),
  B('accident','After the accident','Health',15,['birthcert','medicine','hoodie'],'the get-well card from your old team','A car ran a red light. Four months in hospital and rehab, and the flat went to someone who could pay while you learned to walk again.'),
  B('recovery','The recovery house closed','Health',9,['birthcert','hygienekit','hoodie'],'your seven-month chip','Seven months clean. Then the recovery house lost its funding and closed with a week\'s notice.',{marguerite:5}),
  B('burnout','Burnt out','Health',21,['id','medicine','coat'],'your old nurse\'s fob watch','Twelve years on the wards, and then one morning you could not go in. Nobody pays rent on sick notes for long.',{marguerite:15}),
  // ---- Leaving & systems ----
  B('care','Discharged from care','Leaving & systems',5,['hoodie'],'a bus pass that expired on your birthday','You turned eighteen on a Thursday. By Friday the placement had ended, and the leaflet had a phone number on it.',{tasha:15}),
  B('leaving','Leaving an unsafe home','Leaving & systems',30,['hoodie','water'],'your grandmother\'s ring, on a string','You left with what fitted in your pockets. Leaving was the right call. That does not make tonight easier.'),
  B('released','Released','Leaving & systems',45,['hoodie'],'letters from your sister, held with a rubber band','Four years inside. The address on your release form was your mum\'s. She had moved, and nobody told the form.'),
  B('veteran','Out of the service','Leaving & systems',20,['id','coat','sleepingbag'],'your service tags','Eleven years in uniform. Civilian life had no orders in it, and the savings went while you worked out how it worked.',{ray:20}),
  B('youthshelter','Aged out of the youth shelter','Leaving & systems',6,['birthcert','hoodie','backpack'],'a friendship bracelet from the youth shelter','The youth shelter keeps you until twenty-one. You turned twenty-one on a Sunday.',{tasha:10}),
  B('sanctioned','Benefits stopped','Leaving & systems',2,['id','hoodie'],'the letter you never received, which arrived later','A missed letter, a missed appointment, a sanction. Six weeks with nothing coming in was enough to lose the room.',{tasha:5}),
  B('identity','Identity stolen','Leaving & systems',16,['birthcert','coat','phone'],'a folder of crime reference numbers','Someone took out loans in your name. Your credit, your bank account and your tenancy application were all frozen at once.'),
  B('community','Left a closed community','Leaving & systems',11,['coat'],'a hymn book with your name inside','You grew up inside a closed community and walked out at twenty-four, with no bank account and nobody outside it.'),
  // ---- Disaster & bad luck ----
  B('fire','House fire','Disaster & bad luck',25,['hoodie','water'],'a scorched photograph','An electrical fire next door spread through the roof. Everyone got out. Nothing else did.'),
  B('flood','The flood','Disaster & bad luck',18,['birthcert','coat','tarp'],'a watermarked postcard','The river came up in the spring, and the ground-floor flats never reopened. The insurance was the landlord\'s, not yours.'),
  B('wildfire','Wildfire evacuation','Disaster & bad luck',27,['id','backpack','hoodie','water'],'your house number, salvaged from the ash','Ten minutes\' warning and one bag. The town is still on the map. Your street is not.'),
  B('storm','Storm damage','Disaster & bad luck',14,['birthcert','coat','blanket'],'a pine cone from the tree that fell','A tree came through the roof in the winter storm. The landlord took the insurance and did not rebuild.'),
  B('movingday','Robbed on moving day','Disaster & bad luck',13,['hoodie'],'the van-hire receipt','Everything you owned spent one night in a hire van between flats. In the morning the van was gone, and so was the deposit for the new place.'),
  B('sublet','Sublet scam','Disaster & bad luck',5,['id','coat','phone'],'the fake contract, beautifully typed','You paid three months up front for a room the "landlord" did not own. The real owner changed the locks.')
];

export const BACKSTORIES={};for(const b of LIST)BACKSTORIES[b.id]=b;
export const BACKSTORY_GROUPS=[...new Set(LIST.map(b=>b.group))];
