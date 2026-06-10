//start page
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password'); 
const loginBtn = document.getElementById('loginBtn');
//switch after login
const loginSection = document.getElementById('login-section');
const appSection = document.getElementById('app-section');
const loggedUserSpan = document.getElementById('logged-user');

const usernameRegEx = /^#\d{3}_[a-zA-Z]{3,}$/;
const passwordRegEx = /^(?=.*\d)(?=.*[a-z])[a-zA-Z0-9]{5,}[@#\$%]$/;

const reloadBtn = document.getElementById('reload-btn');
const clearSavedBtn = document.getElementById('clear-saved-btn');

const titleFilterInput = document.getElementById('titleFilterInput');
const yearFilterInput = document.getElementById('yearFilterInput');
const scoreFilterInput = document.getElementById('scoreFilterInput');

const noResultDiv = document.getElementById('no-results');
const moviesTable = document.getElementById('movies-table');
const moviesBody = document.getElementById('movies-body');

const savedBody = document.getElementById('saved-body');
const totalSavedDiv = document.getElementById('total-saved');
const averageScoreDiv = document.getElementById('average-score');

let allMovies=[];
let savedMovies=[];

loginBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    let errors=[];

    if(!usernameRegEx.test(username)){
        errors.push("Username ne valja");
        usernameInput.classList.add('invalid');
        usernameInput.classList.remove('valid');
    }else{
        usernameInput.classList.add('valid');
        usernameInput.classList.remove('invalid');
    }

    if(!passwordRegEx.test(password)){
        errors.push("Sifra ne valja");
        passwordInput.classList.add('invalid');
        passwordInput.classList.remove('valid');
    }else{
        passwordInput.classList.add('valid');
        passwordInput.classList.remove('invalid');
    }

    if(errors.length>0){
        alert("greska pri prijavi: \n\n" + errors.join("\n\n"));
        return;
    }

    loggedUserSpan.textContent = username;
    loginSection.style.display='none';
    appSection.style.display='block';

    loadData();
})

async function loadData(){
    const source = document.querySelector('input[name="data-source"]:checked').value;
    let loadedMovies=[];

    if (source === 'xml'){
        const response = await fetch('imdb.xml');
        if(!response.ok) throw new Error("Failed");
        const xmlTekst = await response.text();

        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlTekst , 'application/xml');
  
        const movieElements = xmlDoc.getElementsByTagName('Movie');

        for(let movieEl of movieElements){
            const title = movieEl.querySelector('Series_Title')?.textContent || 'Nepoznat naslov';
            const director = movieEl.querySelector('Director')?.textContent || 'Nepoznat reziser';
            const yearStr = movieEl.querySelector('Released_Year')?.textContent || '0';
            const scoreStr = movieEl.querySelector('Meta_score')?.textContent || '0';

            const genreEls = movieEl.querySelectorAll('Genres Genre');
            const genres = Array.from(genreEls).map(el => el.textContent);

            loadedMovies.push({
                title: title,
                director: director,
                year: parseInt(yearStr,10) || 0,
                score: parseInt(scoreStr,10) || 0,
                genres: genres
            });
        }
  
    }
    else{
        const response = await fetch('imdb.json');
        if(!response.ok) throw new Error("Failed");
        const jsonData = await response.json();

        const moviesArray = jsonData.movies || [];
        for(let item of moviesArray){
            const m=item.movie;
            loadedMovies.push({
                title: m.series_title || 'Nepoznat naslov',
                director: m.director || 'Nepoznat reziser',
                year: parseInt(m.released_year,10) || 0,
                score: parseInt(m.meta_score,10) || 0,
                genres: m.genres || []
            });
        }
    }

    allMovies = loadedMovies;

    loadYearFilter();

    resetFilterInput();

    applyFilters();

};

reloadBtn.addEventListener('click', loadData);

function resetFilterInput(){
    titleFilterInput.value='';
    yearFilterInput.value='';
    scoreFilterInput.value='';
};

function loadYearFilter(){
    const years= allMovies.map(m =>m.year).filter(y => y>0);

    const uniqueYears = [...new Set(years)];

    uniqueYears.sort((a,b) => a-b);
    yearFilterInput.innerHTML='<option value="">- sve godine -</option>';
    uniqueYears.forEach(year =>{
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearFilterInput.appendChild(option);
    });
};

function renderMoviesTable(moviestoRender){
    moviesBody.innerHTML='';

    if(moviestoRender.length===0){
        moviesTable.style.display='none';
        noResultDiv.style.display='block';
        return;
    }
    moviesTable.style.display='block';
    noResultDiv.style.display='none';
    
    moviestoRender.forEach(movie =>{
        const tr = document.createElement('tr');

        const isSaved = savedMovies.some(sm => sm.title === movie.title);

        tr.innerHTML =`
        <td>${movie.title}</td>
        <td>${movie.director}</td>
        <td>${movie.year}</td>
        <td><span class="score-badge">${movie.score}</span></td>
        <td>${movie.genres.join(', ')}</td>
        <td>
            <button class="save-btn" ${isSaved ? 'disabled' : ''}>
                ${isSaved ? 'Sacuvan' : 'Sacuvaj'}
            </button>
        </td>
        `;

        const saveBtn = tr.querySelector(".save-btn");
        saveBtn.addEventListener('click', () =>{
            saveMovie(movie);
        });

        moviesBody.appendChild(tr);
    });
};

function applyFilters(){
    const titleQuery = titleFilterInput.value.toLowerCase().trim();
    const selectedYear = yearFilterInput.value;
    const selectedScoreRange = scoreFilterInput.value;

    const filtered = allMovies.filter(movie =>{
        if(titleQuery !=='' && !movie.title.toLowerCase().includes(titleQuery)) {
            return false;
        }
        if(selectedYear !=='' && movie.year.toString()!==selectedYear) {
            return false;
        }
        if(selectedScoreRange !=='') {
            const score = movie.score;
            if(selectedScoreRange === 'bad' && (score <0 || score > 49)){
                return false;
            }
            if(selectedScoreRange === 'average' && (score <50 || score > 74)){
                return false;
            }
            if(selectedScoreRange === 'good' && (score <75 || score > 100)){
                return false;
            }
        }

        return true;
    });

    renderMoviesTable(filtered);
};


titleFilterInput.addEventListener('input',applyFilters);
yearFilterInput.addEventListener('change',applyFilters);
scoreFilterInput.addEventListener('change',applyFilters);

function saveMovie(movie){
    if(savedMovies.some(sm => sm.title === movie.title)) return;
    savedMovies.push(movie);
    renderSavedTable();
    applyFilters();
};


function renderSavedTable(){
    savedBody.innerHTML = '';

    if(savedMovies.length === 0){
        savedBody.innerHTML = `
            <tr>
                <td colspan="2" class="empty-msg">Nema sačuvanih filmova</td>
            </tr>
        `;
        totalSavedDiv.textContent='0';
        averageScoreDiv.textContent='0.0';
        return;
    }

    savedMovies.forEach(movie =>{
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${movie.title}</td>
            <td class="mscore">${movie.score}</td>
        `;
        savedBody.appendChild(tr);
    });

    const total = savedMovies.length;
    const sum = savedMovies.reduce((acc,m) => acc + m.score , 0);
    const average = (sum/total).toFixed(1);

    totalSavedDiv.textContent = total;
    averageScoreDiv.textContent = average;
};

clearSavedBtn.addEventListener('click', () => {
    savedMovies=[];
    renderSavedTable();
    applyFilters();
});